import { gamma, sentEmails } from '../support/backend.js'
import { after, before, test } from 'node:test'
import * as assert from 'node:assert/strict'
import Fastify from 'fastify'
import { eq } from 'drizzle-orm'
import { calculateLossPoints, calculateWinPoints } from '@pulse/shared'
import type { ListPicksResponse, MarketsResponse, PicksAnalytics } from '@pulse/schemas'
import { getDb } from '../../src/db/index.js'
import { event, league, market, pick } from '../../src/db/schema.js'
import app from '../../src/plugin.js'

const HOUR = 60 * 60 * 1000
const email = 'sam@example.com'
const fastify = Fastify()
let cookie = ''

type GammaMarketStub = { id: string; sportsMarketType: string; closed: boolean; outcomePrices: string; umaResolutionStatus?: string }

function gammaMarket(id: string, sportsMarketType: string, names: string[], prices: number[], line: number | null = null) {
  return {
    id,
    conditionId: `c-${id}`,
    sportsMarketType,
    line,
    outcomes: JSON.stringify(names),
    outcomePrices: JSON.stringify(prices.map(String)),
    volumeNum: 100,
    closed: false,
    gameStartTime: new Date(Date.now() + HOUR).toISOString(),
  }
}

const lakers = ['Lakers', 'Celtics']
const openGame = {
  id: 'game1',
  title: 'Lakers vs. Celtics',
  closed: false,
  volume: 5000,
  score: '0-0',
  live: false,
  markets: [
    gammaMarket('ml', 'moneyline', lakers, [0.25, 0.75]),
    gammaMarket('sp', 'spreads', ['Celtics', 'Lakers'], [0.5, 0.5], -4.5),
    gammaMarket('tot', 'totals', ['Over', 'Under'], [0.6, 0.4], 220.5),
    gammaMarket('prop', 'player_points', ['Yes', 'No'], [0.5, 0.5]),
  ],
}

async function api<T = { error?: string }>(method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object, headers = {}) {
  const res = await fastify.inject({ method, url, payload, headers: { cookie, origin: 'http://localhost:5173', ...headers } })
  return { status: res.statusCode, headers: res.headers, body: (res.payload ? JSON.parse(res.payload) : undefined) as T }
}

const ingest = (secret = 'test-ingest-secret') => api('POST', '/api/ingest/nba', undefined, { authorization: `Bearer ${secret}` })
const signUp = () => api<{ message?: string }>('POST', '/api/auth/sign-up/email', { name: 'Sam', email, password: 'correct-horse' })

async function marketId(externalId: string) {
  const [row] = await getDb().select({ id: market.id }).from(market).where(eq(market.externalId, externalId))
  return row.id
}
const submit = async (externalId: string, outcomeIndex: number) =>
  api('POST', '/api/picks', { marketId: await marketId(externalId), outcomeIndex })
const heldMarkets = async () =>
  (await api<MarketsResponse>('GET', '/api/markets')).body.events[0].markets.filter((m) => m.yourPick).map((m) => m.marketType).sort()

before(async () => {
  await fastify.register(app)
  await getDb().insert(league).values({ id: 'nba', name: 'NBA', polymarketTagSlug: 'nba' })
  gamma.set('/teams', [{ name: 'Lakers', alias: null, logo: 'lal.png', color: '#552583', record: '10-2' }])
  gamma.set('/events', [openGame])
})
after(() => fastify.close())

test('ingestion needs the shared secret, and rejects everything when none is configured', async () => {
  assert.equal((await ingest('wrong')).status, 401)
  delete process.env.INGEST_SECRET
  assert.equal((await ingest('undefined')).status, 401)
  process.env.INGEST_SECRET = 'test-ingest-secret'
})

test('ingestion lists an open game to signed-out visitors, without out-of-scope markets', async () => {
  assert.equal((await ingest()).status, 200)
  const { body } = await api<MarketsResponse>('GET', '/api/markets')
  assert.equal(body.events.length, 1)
  const [{ event: game, markets }] = body.events
  assert.deepEqual(game.teamA, { name: 'Lakers', logoUrl: 'lal.png', color: '#552583', record: '10-2' })
  assert.equal(game.teamB.name, 'Celtics')
  assert.deepEqual(markets.map((m) => m.marketType).sort(), ['moneyline', 'spreads', 'totals'])
  const moneyline = markets.find((m) => m.marketType === 'moneyline')
  assert.equal(moneyline?.outcomeAPrice, '0.25')
  assert.equal(moneyline?.yourPick, null)
})

test('sign-up emails a code, and a second sign-up with the same email is an error', async () => {
  assert.equal((await signUp()).status, 200)
  const code = /\d{6}/.exec(sentEmails.at(-1)!.text)![0]

  const again = await signUp()
  assert.equal(again.status, 422)
  assert.match(again.body.message!, /already exists/)
  assert.equal(sentEmails.length, 1)

  assert.equal((await api('POST', '/api/auth/email-otp/verify-email', { email, otp: code })).status, 200)
  const signIn = await api('POST', '/api/auth/sign-in/email', { email, password: 'correct-horse' })
  assert.equal(signIn.status, 200)
  cookie = [signIn.headers['set-cookie']].flat().map((c) => c!.split(';')[0]).join('; ')
})

test('picks need a session and a valid body', async () => {
  assert.equal((await api('GET', '/api/picks', undefined, { cookie: '' })).status, 401)
  assert.equal((await api('POST', '/api/picks')).status, 400)
  assert.equal((await api('POST', '/api/picks', { marketId: 'nope', outcomeIndex: 0 })).status, 404)
})

test('a spread replaces the moneyline on the same game, and a total goes with either', async () => {
  assert.equal((await submit('ml', 0)).status, 200)
  assert.equal((await submit('tot', 0)).status, 200)
  assert.deepEqual(await heldMarkets(), ['moneyline', 'totals'])
  assert.equal((await submit('sp', 1)).status, 200)
  assert.deepEqual(await heldMarkets(), ['spreads', 'totals'])
})

test('a pick can be removed while the game is open', async () => {
  await submit('sp', 1)
  assert.equal((await api('DELETE', `/api/picks/${await marketId('sp')}`)).status, 204)
  assert.deepEqual(await heldMarkets(), ['totals'])
})

async function startGame() {
  await submit('ml', 0)
  const started = { startTime: new Date(Date.now() - HOUR) }
  await getDb().update(event).set(started)
  const markets = openGame.markets.map((m) => ({ ...m, gameStartTime: started.startTime.toISOString() }))
  return { ...openGame, markets }
}

test('a started game locks picks and hides its in-progress score', async () => {
  const game = await startGame()
  gamma.set('/events', [{ ...game, live: true, score: '12-8' }])
  gamma.set('/events/game1', { ...game, live: true, score: '12-8' })
  assert.equal((await ingest()).status, 200)

  assert.deepEqual((await api<MarketsResponse>('GET', '/api/markets')).body.events, [])
  assert.equal((await submit('ml', 1)).status, 409)
  assert.equal((await api('DELETE', `/api/picks/${await marketId('ml')}`)).status, 409)

  const { body } = await api<ListPicksResponse>('GET', '/api/picks')
  assert.deepEqual(body.picks.map((p) => [p.status, p.event.teamAScore]), [['pending', null], ['pending', null]])
})

test('a finished game settles picks once, and a 50/50 resolution has no winner', async () => {
  const resolve = (id: string, prices: number[]): GammaMarketStub => ({
    ...openGame.markets.find((m) => m.id === id)!,
    closed: true,
    umaResolutionStatus: 'resolved',
    outcomePrices: JSON.stringify(prices.map(String)),
  })
  gamma.set('/events', [])
  gamma.set('/events/game1', { ...openGame, closed: true, live: false, score: '110-102' })
  gamma.set('/markets/ml', resolve('ml', [1, 0]))
  gamma.set('/markets/tot', resolve('tot', [0.5, 0.5]))
  assert.equal((await ingest()).status, 200)

  const { body } = await api<ListPicksResponse>('GET', '/api/picks?status=won,lost')
  assert.equal(body.total, 1)
  const [won] = body.picks
  assert.equal(won.status, 'won')
  assert.equal(won.points, calculateWinPoints(0.25))
  assert.deepEqual([won.event.teamAScore, won.event.teamBScore], [110, 102])
  assert.ok(won.pick.settledAt)
  assert.deepEqual(body.stats, { won: 1, lost: 0, totalPoints: won.points, winRate: 1, streak: { type: 'won', count: 1 } })

  const pending = await api<ListPicksResponse>('GET', '/api/picks?status=pending')
  assert.deepEqual(pending.body.picks.map((p) => p.market.marketType), ['totals'])
})

test('sorting, paging, filters and analytics', async () => {
  await getDb().update(pick).set({ settledStatus: 'lost' }).where(eq(pick.marketId, await marketId('tot')))
  const ids = async (query: string) => (await api<ListPicksResponse>('GET', `/api/picks?${query}`)).body.picks.map((p) => p.market.marketType)
  assert.deepEqual(await ids('sortBy=odds&sortDir=desc'), ['totals', 'moneyline'])
  assert.deepEqual(await ids('sortBy=points&sortDir=desc'), ['moneyline', 'totals'])
  assert.deepEqual(await ids('sortBy=points&sortDir=desc&limit=1&page=2'), ['totals'])
  assert.deepEqual(await ids('marketType=totals'), ['totals'])
  assert.deepEqual(await ids('league=nfl'), [])
  assert.deepEqual(await ids(`to=${new Date(Date.now() - 2 * HOUR).toISOString()}`), [])

  const { body } = await api<PicksAnalytics>('GET', '/api/picks/analytics')
  const points = calculateWinPoints(0.25) + calculateLossPoints(0.6)
  assert.ok(Math.abs(body.pointsOverTime.at(-1)!.cumulativePoints - points) < 1e-9)
  assert.deepEqual(body.byLeague.map((g) => [g.label, g.won, g.lost]), [['NBA', 1, 1]])
  assert.equal(body.byMarketType.length, 2)
})
