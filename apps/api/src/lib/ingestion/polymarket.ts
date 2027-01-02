import { and, eq, gte, isNull, lte, ne } from 'drizzle-orm'
import { MARKET_TYPES, type MarketStatus, type MarketType } from '@pulse/shared'
import { getDb } from '../../db/index.js'
import { event, league, market, team } from '../../db/schema.js'
import { settlePicksForMarket } from '../picks.js'
import {
  fetchGammaEventsByIds,
  fetchGammaMarketsByIds,
  fetchGammaTeams,
  fetchOpenGammaEvents,
  parseOutcomes,
  type GammaEvent,
  type GammaMarket,
  type GammaTeam,
} from '../polymarket/gamma-client.js'

type League = typeof league.$inferSelect
type InScopeMarket = GammaMarket & { sportsMarketType: MarketType }

const DAY_MS = 24 * 60 * 60 * 1000
// Gamma has no date filter and keeps season-long markets open for months, so writes are bounded here.
const DISCOVERY_WINDOW_MS = 14 * DAY_MS
// Stops rechecking markets Polymarket never resolves (postponed games, stuck oracles).
const RECHECK_MAX_AGE_MS = 3 * DAY_MS

function isInScope(raw: GammaMarket): raw is InScopeMarket {
  return (MARKET_TYPES as readonly (string | null)[]).includes(raw.sportsMarketType)
}

function marketStatus(raw: GammaMarket): MarketStatus {
  if (!raw.closed) return 'scheduled'
  return raw.umaResolutionStatus === 'resolved' ? 'resolved' : 'closed'
}

// The fields of a market that change after it's created.
function marketFields(raw: GammaMarket) {
  const { prices } = parseOutcomes(raw)
  const status = marketStatus(raw)
  // Canceled games and pushes resolve 50/50, which has no winner.
  const hasWinner = status === 'resolved' && prices[0] !== prices[1]
  return {
    outcomeAPrice: String(prices[0]),
    outcomeBPrice: String(prices[1]),
    status,
    resolvedOutcomeIndex: hasWinner ? (prices[0] > prices[1] ? 0 : 1) : null,
    volume: String(raw.volumeNum ?? 0),
    lastSyncedAt: new Date(),
  }
}

// Null until the game is over: Gamma's score also updates during play.
function finalScore(raw: GammaEvent, startTime: Date) {
  const match = /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(raw.score ?? '')
  if (!match || raw.live || startTime > new Date()) return { teamAScore: null, teamBScore: null }
  return { teamAScore: Number(match[1]), teamBScore: Number(match[2]) }
}

async function upsertTeam(leagueId: string, gammaTeams: GammaTeam[], name: string): Promise<string> {
  const match = gammaTeams.find((t) => t.name === name || t.alias === name)
  // Omits keys on a miss so a lookup gap can't blank out previously resolved fields.
  const fields = { name, ...(match && { logoUrl: match.logo, color: match.color, record: match.record }) }
  const [row] = await getDb()
    .insert(team)
    .values({ leagueId, ...fields })
    .onConflictDoUpdate({ target: [team.leagueId, team.name], set: fields })
    .returning({ id: team.id })
  return row.id
}

async function upsertEvent(leagueId: string, gammaTeams: GammaTeam[], raw: GammaEvent) {
  const markets = raw.markets.filter(isInScope)
  // Spread/total markets list outcomes in either order; only moneyline's order is stable.
  const moneyline = markets.find((m) => m.sportsMarketType === 'moneyline')
  if (!moneyline?.gameStartTime) return
  const startTime = new Date(moneyline.gameStartTime)
  if (startTime.getTime() > Date.now() + DISCOVERY_WINDOW_MS) return

  const [nameA, nameB] = parseOutcomes(moneyline).names
  const teamAId = await upsertTeam(leagueId, gammaTeams, nameA)
  const teamBId = await upsertTeam(leagueId, gammaTeams, nameB)

  const fields = {
    title: raw.title,
    startTime,
    status: raw.closed ? 'closed' : 'scheduled',
    volume: String(raw.volume ?? 0),
    isLive: raw.live ?? false,
    lastSyncedAt: new Date(),
    ...finalScore(raw, startTime),
  } as const
  const [eventRow] = await getDb()
    .insert(event)
    .values({ externalId: raw.id, leagueId, teamAId, teamBId, ...fields })
    .onConflictDoUpdate({ target: event.externalId, set: fields })
    .returning({ id: event.id })

  for (const rawMarket of markets) await upsertMarket(eventRow.id, rawMarket)
}

async function upsertMarket(eventId: string, raw: InScopeMarket) {
  const [outcomeAName, outcomeBName] = parseOutcomes(raw).names
  const fields = marketFields(raw)
  const [row] = await getDb()
    .insert(market)
    .values({
      externalId: raw.id,
      conditionId: raw.conditionId,
      eventId,
      marketType: raw.sportsMarketType,
      line: raw.line == null ? null : String(raw.line),
      outcomeAName,
      outcomeBName,
      ...fields,
    })
    .onConflictDoUpdate({ target: market.externalId, set: fields })
    .returning({ id: market.id })

  if (fields.resolvedOutcomeIndex !== null) await settlePicksForMarket(row.id, fields.resolvedOutcomeIndex)
}

// Discovery only queries closed=false, so a resolved market is never returned by it again.
async function recheckUnresolvedMarkets(leagueId: string) {
  const db = getDb()
  const tracked = await db
    .select({ id: market.id, externalId: market.externalId, status: market.status })
    .from(market)
    .innerJoin(event, eq(market.eventId, event.id))
    .where(
      and(
        ne(market.status, 'resolved'),
        eq(event.leagueId, leagueId),
        gte(event.startTime, new Date(Date.now() - RECHECK_MAX_AGE_MS)),
      ),
    )
  const trackedById = new Map(tracked.map((row) => [row.externalId, row]))

  for await (const raw of fetchGammaMarketsByIds([...trackedById.keys()])) {
    const row = trackedById.get(raw.id)
    const fields = marketFields(raw)
    if (!row || fields.status === row.status) continue
    // Settles first: once marked resolved, a market is never rechecked, so a failure between the two must retry.
    if (fields.resolvedOutcomeIndex !== null) await settlePicksForMarket(row.id, fields.resolvedOutcomeIndex)
    await db.update(market).set(fields).where(eq(market.id, row.id))
  }
}

// Polymarket sets the event score when the game ends, usually before its markets resolve.
async function recheckEventScores(leagueId: string) {
  const db = getDb()
  const now = new Date()
  const tracked = await db
    .select({ externalId: event.externalId, startTime: event.startTime })
    .from(event)
    .where(
      and(
        isNull(event.teamAScore),
        eq(event.leagueId, leagueId),
        gte(event.startTime, new Date(now.getTime() - RECHECK_MAX_AGE_MS)),
        lte(event.startTime, now),
      ),
    )
  const startTimes = new Map(tracked.map((row) => [row.externalId, row.startTime]))

  for await (const raw of fetchGammaEventsByIds([...startTimes.keys()])) {
    const score = finalScore(raw, startTimes.get(raw.id) ?? now)
    if (score.teamAScore === null) continue
    await db.update(event).set({ ...score, isLive: false, lastSyncedAt: now }).where(eq(event.externalId, raw.id))
  }
}

export async function getLeagues(leagueId?: string): Promise<League[]> {
  return getDb().select().from(league).where(leagueId ? eq(league.id, leagueId) : undefined)
}

export async function ingestLeague({ id, polymarketTagSlug }: League): Promise<void> {
  const gammaTeams = await fetchGammaTeams(polymarketTagSlug)
  for await (const raw of fetchOpenGammaEvents(polymarketTagSlug)) await upsertEvent(id, gammaTeams, raw)
  await recheckUnresolvedMarkets(id)
  await recheckEventScores(id)
}
