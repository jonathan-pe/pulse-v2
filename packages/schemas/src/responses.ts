import type { GroupBreakdown, MarketType, PointsOverTimePoint, ScoredPick, SettledStatus } from '@pulse/shared'

export interface TeamSummary {
  name: string
  logoUrl: string | null
  color: string | null
  record: string | null
}

export interface MarketWithPick {
  id: string
  marketType: MarketType
  line: string | null
  outcomeAName: string
  outcomeAPrice: string
  outcomeBName: string
  outcomeBPrice: string
  volume: string
  yourPick: { outcomeIndex: number; priceAtPick: string } | null
}

export interface EventWithMarkets {
  event: {
    id: string
    title: string
    startTime: string
    leagueId: string
    volume: string
    isLive: boolean
    lastSyncedAt: string
    teamA: TeamSummary
    teamB: TeamSummary
  }
  markets: MarketWithPick[]
}

export interface MarketsResponse {
  events: EventWithMarkets[]
}

export type PickResult = ScoredPick & {
  pick: { id: string; outcomeIndex: number; priceAtPick: string; settledAt: string | null }
  market: { marketType: MarketType; line: string | null; outcomeAName: string; outcomeBName: string }
  event: {
    startTime: string
    teamA: TeamSummary
    teamB: TeamSummary
    teamAScore: number | null
    teamBScore: number | null
  }
}

export interface PicksStats {
  won: number
  lost: number
  totalPoints: number
  winRate: number | null
  streak: { type: SettledStatus | null; count: number }
}

export interface ListPicksResponse {
  picks: PickResult[]
  total: number
  page: number
  limit: number
  stats: PicksStats
}

export interface PicksAnalytics {
  pointsOverTime: PointsOverTimePoint[]
  byLeague: GroupBreakdown[]
  byMarketType: GroupBreakdown[]
}

export interface CreatePickResponse {
  pick: { priceAtPick: string }
}
