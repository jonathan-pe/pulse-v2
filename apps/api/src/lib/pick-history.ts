import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { ListPicksQuery, ListPicksResponse, PickResult, PicksAnalytics, PicksFilter, PicksStats } from '@pulse/schemas'
import {
  breakdownBy,
  isSettled,
  pointsOverTime,
  scorePick,
  scoreSettledPick,
  type MarketStatus,
  type ScoredPick,
  type SettledStatus,
} from '@pulse/shared'
import { getDb } from '../db/index.js'
import { event, league, market, pick, team } from '../db/schema.js'

const teamA = alias(team, 'team_a')
const teamB = alias(team, 'team_b')

// A settled status is permanent, but its points always follow the current rule.
export function scoreStoredPick(
  stored: { outcomeIndex: number; priceAtPick: string; settledStatus: SettledStatus | null },
  storedMarket: { status: MarketStatus; resolvedOutcomeIndex: number | null },
  eventStartTime: Date,
): ScoredPick {
  const priceAtPick = Number(stored.priceAtPick)
  if (stored.settledStatus !== null) return scoreSettledPick(priceAtPick, stored.settledStatus)
  return scorePick({
    outcomeIndex: stored.outcomeIndex,
    priceAtPick,
    marketStatus: storedMarket.status,
    resolvedOutcomeIndex: storedMarket.resolvedOutcomeIndex,
    eventStartTime,
  })
}

// Newest game first. Scored here, not in SQL, because an unsettled pick's status is derived rather than stored.
async function loadScoredPicks(userId: string, filter: PicksFilter) {
  const rows = await getDb()
    .select({ pick, market, event, league, teamA, teamB })
    .from(pick)
    .innerJoin(market, eq(pick.marketId, market.id))
    .innerJoin(event, eq(market.eventId, event.id))
    .innerJoin(league, eq(event.leagueId, league.id))
    .innerJoin(teamA, eq(event.teamAId, teamA.id))
    .innerJoin(teamB, eq(event.teamBId, teamB.id))
    .where(
      and(
        eq(pick.userId, userId),
        filter.league ? eq(event.leagueId, filter.league) : undefined,
        filter.marketType ? eq(market.marketType, filter.marketType) : undefined,
        filter.from ? gte(event.startTime, filter.from) : undefined,
        filter.to ? lte(event.startTime, filter.to) : undefined,
      ),
    )
    .orderBy(desc(event.startTime), desc(pick.id))

  return rows.map((row) => ({ ...row, ...scoreStoredPick(row.pick, row.market, row.event.startTime) }))
}

type ScoredRow = Awaited<ReturnType<typeof loadScoredPicks>>[number]

function computeStats(newestFirst: ScoredRow[]): PicksStats {
  const settled = newestFirst.filter(isSettled)
  const won = settled.filter((row) => row.status === 'won').length
  const latest = settled[0]?.status ?? null
  const streakEnd = settled.findIndex((row) => row.status !== latest)

  return {
    won,
    lost: settled.length - won,
    totalPoints: settled.reduce((sum, row) => sum + row.points, 0),
    winRate: settled.length > 0 ? won / settled.length : null,
    streak: { type: latest, count: streakEnd === -1 ? settled.length : streakEnd },
  }
}

const SORT_VALUE: Record<ListPicksQuery['sortBy'], (row: ScoredRow) => number> = {
  date: (row) => row.event.startTime.getTime(),
  points: (row) => row.points ?? 0,
  odds: (row) => Number(row.pick.priceAtPick),
}

function toTeamSummary({ name, logoUrl, color, record }: typeof team.$inferSelect) {
  return { name, logoUrl, color, record }
}

function toPickResult(row: ScoredRow): PickResult {
  const { id, outcomeIndex, priceAtPick, settledAt } = row.pick
  const { marketType, line, outcomeAName, outcomeBName } = row.market
  const { startTime, teamAScore, teamBScore } = row.event
  const score: ScoredPick = isSettled(row) ? { status: row.status, points: row.points } : { status: row.status, points: null }
  return {
    ...score,
    pick: { id, outcomeIndex, priceAtPick, settledAt: settledAt?.toISOString() ?? null },
    market: { marketType, line, outcomeAName, outcomeBName },
    event: {
      startTime: startTime.toISOString(),
      teamA: toTeamSummary(row.teamA),
      teamB: toTeamSummary(row.teamB),
      teamAScore,
      teamBScore,
    },
  }
}

export async function listPicks(userId: string, query: ListPicksQuery): Promise<ListPicksResponse> {
  const { page, limit, sortBy, sortDir, status } = query
  const scored = await loadScoredPicks(userId, query)
  const matching = status.length > 0 ? scored.filter((row) => status.includes(row.status)) : scored

  const valueOf = SORT_VALUE[sortBy]
  const direction = sortDir === 'asc' ? 1 : -1
  const sorted = matching.toSorted((a, b) => (valueOf(a) - valueOf(b)) * direction)

  return {
    picks: sorted.slice((page - 1) * limit, page * limit).map(toPickResult),
    total: matching.length,
    page,
    limit,
    // Ignores the status filter: a "won"-only view would always show a 100% win rate.
    stats: computeStats(scored),
  }
}

export async function getPicksAnalytics(userId: string, filter: PicksFilter): Promise<PicksAnalytics> {
  const settled = (await loadScoredPicks(userId, filter)).filter(isSettled).map((row) => ({
    points: row.points,
    isCorrect: row.status === 'won',
    eventStartTime: row.event.startTime,
    league: row.league,
    marketType: row.market.marketType,
  }))

  return {
    pointsOverTime: pointsOverTime(settled),
    byLeague: breakdownBy(settled, (row) => ({ key: row.league.id, label: row.league.name })),
    byMarketType: breakdownBy(settled, (row) => ({ key: row.marketType, label: row.marketType })),
  }
}
