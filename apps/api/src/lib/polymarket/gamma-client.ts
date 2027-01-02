import type { Response as UndiciResponse } from 'undici-types'

const GAMMA_BASE_URL = 'https://gamma-api.polymarket.com'
const PAGE_SIZE = 100 // Gamma's cap, whatever limit is requested
const FETCH_CONCURRENCY = 20

export interface GammaMarket {
  id: string
  conditionId: string
  sportsMarketType: string | null
  line: number | null | undefined
  outcomes: string // JSON-encoded string array, e.g. '["Team A","Team B"]'
  outcomePrices: string // JSON-encoded string array, e.g. '["0.42","0.58"]'
  volumeNum: number | null | undefined
  closed: boolean
  umaResolutionStatus?: string
  // Kickoff time — unlike the event's startDate, which is when the market was created.
  gameStartTime: string | null
}

export interface GammaEvent {
  id: string
  title: string
  closed: boolean
  // More accurate than summing each market's volumeNum.
  volume: number | null | undefined
  // "teamAScore-teamBScore" (e.g. "27-7") in moneyline outcome order. Updates while the game is live.
  score: string | null | undefined
  live: boolean | null | undefined
  markets: GammaMarket[]
}

// Outcome text matches `name` or `alias` depending on league, and /teams silently ignores alias/search params.
export interface GammaTeam {
  name: string
  alias: string | null
  logo: string
  color: string | null
  record: string | null
}

export function parseOutcomes(market: GammaMarket): { names: [string, string]; prices: [number, number] } {
  const names = JSON.parse(market.outcomes) as [string, string]
  const prices = (JSON.parse(market.outcomePrices) as string[]).map(Number) as [number, number]
  return { names, prices }
}

async function gammaFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const url = new URL(path, GAMMA_BASE_URL)
  url.search = new URLSearchParams(params).toString()
  // Type-only cast: Vercel's build sandbox resolves an incomplete global Response type.
  const response = (await fetch(url)) as unknown as UndiciResponse
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Gamma API ${path} failed: ${response.status} ${await response.text()}`)
  }
  return (await response.json()) as T
}

async function* fetchPages<T>(path: string, params: Record<string, string>): AsyncGenerator<T> {
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await gammaFetch<T[]>(path, { ...params, limit: String(PAGE_SIZE), offset: String(offset) })
    if (!page) throw new Error(`Gamma API ${path} not found`)
    if (page.length === 0) return
    yield* page
  }
}

// One request per id, because Gamma's batch form (`/markets?id=`) silently omits closed markets.
async function* fetchByIds<T>(path: string, ids: string[]): AsyncGenerator<T> {
  for (let i = 0; i < ids.length; i += FETCH_CONCURRENCY) {
    const batch = ids.slice(i, i + FETCH_CONCURRENCY)
    for (const item of await Promise.all(batch.map((id) => gammaFetch<T>(`${path}/${id}`)))) {
      if (item) yield item
    }
  }
}

export const fetchOpenGammaEvents = (tagSlug: string) => fetchPages<GammaEvent>('/events', { tag_slug: tagSlug, closed: 'false' })
export const fetchGammaEventsByIds = (ids: string[]) => fetchByIds<GammaEvent>('/events', ids)
export const fetchGammaMarketsByIds = (ids: string[]) => fetchByIds<GammaMarket>('/markets', ids)
export const fetchGammaTeams = (league: string) => Array.fromAsync(fetchPages<GammaTeam>('/teams', { league }))
