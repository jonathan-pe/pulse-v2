import type { Response as UndiciResponse } from 'undici-types'

const GAMMA_BASE_URL = 'https://gamma-api.polymarket.com'

// Type-only cast: Vercel's build sandbox resolves an incomplete global Response type.
function typedFetch(url: URL): Promise<UndiciResponse> {
  return fetch(url) as unknown as Promise<UndiciResponse>
}

export interface GammaMarket {
  id: string
  conditionId: string
  question: string
  sportsMarketType: string | null
  line: number | null | undefined
  outcomes: string // JSON-encoded string array, e.g. '["Team A","Team B"]'
  outcomePrices: string // JSON-encoded string array, e.g. '["0.42","0.58"]'
  // Gamma has no primary-line flag; volume is the best signal for which alternate line is the main one.
  volumeNum: number | null | undefined
  closed: boolean
  closedTime?: string
  umaResolutionStatus?: string
  // Kickoff time — unlike GammaEvent.startDate, which can be months earlier.
  gameStartTime: string | null
}

export interface GammaEvent {
  id: string
  title: string
  startDate: string // market creation time, not game time — see GammaMarket.gameStartTime
  closed: boolean
  // More accurate than summing each market's volumeNum.
  volume: number | null | undefined
  // "teamAScore-teamBScore" (e.g. "27-7") in moneyline outcome order.
  score: string | null | undefined
  live: boolean | null | undefined
  period: string | null | undefined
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

const IN_SCOPE_MARKET_TYPES = new Set(['moneyline', 'spreads', 'totals'])

export function isInScopeMarketType(market: GammaMarket): boolean {
  return market.sportsMarketType !== null && IN_SCOPE_MARKET_TYPES.has(market.sportsMarketType)
}

export function parseOutcomes(market: GammaMarket): { names: [string, string]; prices: [number, number] } {
  const names = JSON.parse(market.outcomes) as [string, string]
  const prices = (JSON.parse(market.outcomePrices) as string[]).map(Number) as [number, number]
  return { names, prices }
}

async function gammaFetch<T>(path: string, params: Record<string, string | number | boolean>): Promise<T> {
  const url = new URL(path, GAMMA_BASE_URL)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value))
  }
  const response = await typedFetch(url)
  if (!response.ok) {
    throw new Error(`Gamma API ${path} failed: ${response.status} ${await response.text()}`)
  }
  return (await response.json()) as T
}

// Gamma caps page size at 100 regardless of the requested limit.
export async function fetchGammaEvents(params: {
  tagSlug: string
  closed: boolean
  limit: number
  offset: number
}): Promise<GammaEvent[]> {
  return gammaFetch<GammaEvent[]>('/events', {
    tag_slug: params.tagSlug,
    closed: params.closed,
    limit: params.limit,
    offset: params.offset,
  })
}

// Not the batch /markets?id= endpoint — it silently excludes closed markets.
async function fetchGammaMarketById(id: string): Promise<GammaMarket | null> {
  const response = await typedFetch(new URL(`/markets/${id}`, GAMMA_BASE_URL))
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Gamma API /markets/${id} failed: ${response.status} ${await response.text()}`)
  }
  return (await response.json()) as GammaMarket
}

const RECHECK_CONCURRENCY = 20

export async function fetchGammaMarketsByIds(ids: string[]): Promise<GammaMarket[]> {
  const results: GammaMarket[] = []
  for (let i = 0; i < ids.length; i += RECHECK_CONCURRENCY) {
    const batch = ids.slice(i, i + RECHECK_CONCURRENCY)
    const fetched = await Promise.all(batch.map(fetchGammaMarketById))
    for (const market of fetched) if (market) results.push(market)
  }
  return results
}

async function fetchGammaEventById(id: string): Promise<GammaEvent | null> {
  const response = await typedFetch(new URL(`/events/${id}`, GAMMA_BASE_URL))
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Gamma API /events/${id} failed: ${response.status} ${await response.text()}`)
  }
  return (await response.json()) as GammaEvent
}

export async function fetchGammaEventsByIds(ids: string[]): Promise<GammaEvent[]> {
  const results: GammaEvent[] = []
  for (let i = 0; i < ids.length; i += RECHECK_CONCURRENCY) {
    const batch = ids.slice(i, i + RECHECK_CONCURRENCY)
    const fetched = await Promise.all(batch.map(fetchGammaEventById))
    for (const event of fetched) if (event) results.push(event)
  }
  return results
}

const TEAMS_PAGE_SIZE = 100

export async function fetchGammaTeams(league: string): Promise<GammaTeam[]> {
  const results: GammaTeam[] = []
  let offset = 0
  while (true) {
    const page = await gammaFetch<GammaTeam[]>('/teams', { league, limit: TEAMS_PAGE_SIZE, offset })
    results.push(...page)
    if (page.length < TEAMS_PAGE_SIZE) break
    offset += TEAMS_PAGE_SIZE
  }
  return results
}

export function matchGammaTeam(teams: GammaTeam[], outcomeName: string): GammaTeam | null {
  return teams.find((t) => t.name === outcomeName || t.alias === outcomeName) ?? null
}
