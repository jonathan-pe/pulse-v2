import { and, desc, eq, gte, inArray, isNull, lte, ne, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import {
  WINNER_MARKET_TYPES,
  breakdownBy,
  calculatePoints,
  isWinnerMarket,
  pointsOverTime,
  scorePick,
  type PickOutcomeStatus,
} from '@pulse/shared'
import { getDb } from '../db/index.js'
import { event, league, market, pick, team } from '../db/schema.js'

const teamA = alias(team, 'pick_team_a')
const teamB = alias(team, 'pick_team_b')
const openTeamA = alias(team, 'open_team_a')
const openTeamB = alias(team, 'open_team_b')

export interface TeamSummary {
  name: string
  logoUrl: string | null
  color: string | null
  record: string | null
}

// market.status lags behind the ingestion cron; startTime locks picks the moment a game starts.
export function marketIsOpenForPicks(
  marketRow: { status: string },
  eventRow: { startTime: Date },
  now = new Date(),
): boolean {
  if (marketRow.status !== 'scheduled') return false
  if (now >= eventRow.startTime) return false
  return true
}

export interface MarketWithPick {
  id: string
  marketType: 'moneyline' | 'spreads' | 'totals'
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
    startTime: Date
    leagueId: string
    volume: string
    isLive: boolean
    lastSyncedAt: Date
    teamA: TeamSummary
    teamB: TeamSummary
  }
  markets: MarketWithPick[]
}

async function fetchOpenEvents(userId: string | undefined, leagueId?: string): Promise<Map<string, EventWithMarkets>> {
  const db = getDb()
  const now = new Date()

  const rows = await db
    .select({
      event,
      market,
      pick,
      teamA: { name: openTeamA.name, logoUrl: openTeamA.logoUrl, color: openTeamA.color, record: openTeamA.record },
      teamB: { name: openTeamB.name, logoUrl: openTeamB.logoUrl, color: openTeamB.color, record: openTeamB.record },
    })
    .from(event)
    .innerJoin(market, eq(market.eventId, event.id))
    .innerJoin(openTeamA, eq(openTeamA.id, event.teamAId))
    .innerJoin(openTeamB, eq(openTeamB.id, event.teamBId))
    .leftJoin(pick, and(eq(pick.marketId, market.id), userId ? eq(pick.userId, userId) : sql`false`))
    .where(
      and(ne(event.status, 'resolved'), ne(market.status, 'resolved'), leagueId ? eq(event.leagueId, leagueId) : undefined),
    )

  const eventsById = new Map<string, EventWithMarkets>()
  for (const row of rows) {
    if (!marketIsOpenForPicks(row.market, row.event, now)) continue

    let entry = eventsById.get(row.event.id)
    if (!entry) {
      entry = { event: { ...row.event, teamA: row.teamA, teamB: row.teamB }, markets: [] }
      eventsById.set(row.event.id, entry)
    }
    entry.markets.push({
      id: row.market.id,
      marketType: row.market.marketType,
      line: row.market.line,
      outcomeAName: row.market.outcomeAName,
      outcomeAPrice: row.market.outcomeAPrice,
      outcomeBName: row.market.outcomeBName,
      outcomeBPrice: row.market.outcomeBPrice,
      volume: row.market.volume,
      yourPick: row.pick ? { outcomeIndex: row.pick.outcomeIndex, priceAtPick: row.pick.priceAtPick } : null,
    })
  }
  return eventsById
}

export async function listOpenMarketsWithPicks(userId: string | undefined, leagueId?: string): Promise<EventWithMarkets[]> {
  const eventsById = await fetchOpenEvents(userId, leagueId)
  return [...eventsById.values()].sort((a, b) => a.event.startTime.getTime() - b.event.startTime.getTime())
}

async function loadMarketWithEvent(marketId: string) {
  const db = getDb()
  const [row] = await db
    .select({ market, event })
    .from(market)
    .innerJoin(event, eq(market.eventId, event.id))
    .where(eq(market.id, marketId))
  return row ?? null
}

export type PickMutationResult =
  | { ok: true; pick: typeof pick.$inferSelect }
  | { ok: false; status: 404 | 409; error: string }

export async function upsertPick(userId: string, marketId: string, outcomeIndex: 0 | 1): Promise<PickMutationResult> {
  const row = await loadMarketWithEvent(marketId)
  if (!row) return { ok: false, status: 404, error: 'Market not found' }
  if (!marketIsOpenForPicks(row.market, row.event)) {
    return { ok: false, status: 409, error: 'Market is locked' }
  }

  const db = getDb()
  const priceAtPick = outcomeIndex === 0 ? row.market.outcomeAPrice : row.market.outcomeBPrice
  const save = db
    .insert(pick)
    .values({ userId, marketId, outcomeIndex, priceAtPick })
    .onConflictDoUpdate({
      target: [pick.userId, pick.marketId],
      set: { outcomeIndex, priceAtPick, updatedAt: new Date() },
    })
    .returning()

  if (!isWinnerMarket(row.market.marketType)) {
    const [saved] = await save
    return { ok: true, pick: saved }
  }

  const rivalMarkets = and(
    eq(market.eventId, row.event.id),
    ne(market.id, marketId),
    inArray(market.marketType, [...WINNER_MARKET_TYPES]),
  )
  const [lockedRival] = await db
    .select({ id: pick.id })
    .from(pick)
    .innerJoin(market, eq(pick.marketId, market.id))
    .where(and(eq(pick.userId, userId), rivalMarkets, ne(market.status, 'scheduled')))
    .limit(1)
  if (lockedRival) {
    return { ok: false, status: 409, error: "You already have a locked moneyline or spread pick on this game, so it can't be replaced" }
  }

  // The lock serializes parallel confirms for one user and game; neon-http batches run as one transaction.
  const [, , [saved]] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${userId}:${row.event.id}`}, 0))`),
    db
      .delete(pick)
      .where(and(eq(pick.userId, userId), inArray(pick.marketId, db.select({ id: market.id }).from(market).where(rivalMarkets)))),
    save,
  ])

  return { ok: true, pick: saved }
}

export type PickDeleteResult = { ok: true } | { ok: false; status: 404 | 409; error: string }

export async function deletePick(userId: string, marketId: string): Promise<PickDeleteResult> {
  const row = await loadMarketWithEvent(marketId)
  if (!row) return { ok: false, status: 404, error: 'Market not found' }
  if (!marketIsOpenForPicks(row.market, row.event)) {
    return { ok: false, status: 409, error: 'Market is locked' }
  }

  const db = getDb()
  await db.delete(pick).where(and(eq(pick.userId, userId), eq(pick.marketId, marketId)))
  return { ok: true }
}

// Per-row rather than SQL UPDATE...CASE so the scoring math lives only in @pulse/shared.
export async function settlePicksForMarket(marketId: string, resolvedOutcomeIndex: number): Promise<void> {
  const db = getDb()
  const unsettled = await db
    .select({ id: pick.id, outcomeIndex: pick.outcomeIndex, priceAtPick: pick.priceAtPick })
    .from(pick)
    .where(and(eq(pick.marketId, marketId), isNull(pick.settledStatus)))

  for (const row of unsettled) {
    const isCorrect = row.outcomeIndex === resolvedOutcomeIndex
    const points = calculatePoints(Number(row.priceAtPick), isCorrect)
    await db
      .update(pick)
      .set({ settledStatus: isCorrect ? 'won' : 'lost', points: String(points), settledAt: new Date() })
      .where(eq(pick.id, row.id))
  }
}

export interface PickResult {
  pick: { id: string; outcomeIndex: number; priceAtPick: string; createdAt: Date; settledAt: Date | null }
  market: {
    id: string
    marketType: 'moneyline' | 'spreads' | 'totals'
    line: string | null
    outcomeAName: string
    outcomeBName: string
  }
  event: {
    id: string
    title: string
    startTime: Date
    leagueId: string
    teamAName: string
    teamBName: string
    teamALogoUrl: string | null
    teamAColor: string | null
    teamBLogoUrl: string | null
    teamBColor: string | null
    teamAScore: number | null
    teamBScore: number | null
  }
  status: PickOutcomeStatus
  points: number | null
}

export interface ListMyPicksParams {
  page: number
  limit: number
  sortBy: 'date' | 'points' | 'odds'
  sortDir: 'asc' | 'desc'
  status?: PickOutcomeStatus[]
  league?: string[]
  marketType?: Array<'moneyline' | 'spreads' | 'totals'>
  from?: Date
  to?: Date
}

export interface PicksStats {
  won: number
  lost: number
  pending: number
  upcoming: number
  totalPoints: number
  winRate: number | null
  streak: { type: 'won' | 'lost' | null; count: number }
}

export interface ListMyPicksResult {
  picks: PickResult[]
  total: number
  stats: PicksStats
}

function computeStats(results: PickResult[]): PicksStats {
  const stats: PicksStats = {
    won: 0,
    lost: 0,
    pending: 0,
    upcoming: 0,
    totalPoints: 0,
    winRate: null,
    streak: { type: null, count: 0 },
  }

  for (const result of results) {
    stats[result.status] += 1
    if (result.status === 'won' || result.status === 'lost') {
      stats.totalPoints += result.points ?? 0
    }
  }

  const settled = stats.won + stats.lost
  if (settled > 0) {
    stats.winRate = stats.won / settled
  }

  const byDateDesc = [...results].sort((a, b) => b.event.startTime.getTime() - a.event.startTime.getTime())
  for (const result of byDateDesc) {
    if (result.status !== 'won' && result.status !== 'lost') continue
    if (stats.streak.type === null) {
      stats.streak = { type: result.status, count: 1 }
    } else if (stats.streak.type === result.status) {
      stats.streak.count += 1
    } else {
      break
    }
  }

  return stats
}

function buildPicksFilter(
  userId: string,
  filters: { league?: string[]; marketType?: Array<'moneyline' | 'spreads' | 'totals'>; from?: Date; to?: Date },
) {
  return and(
    eq(pick.userId, userId),
    filters.league?.length ? inArray(event.leagueId, filters.league) : undefined,
    filters.marketType?.length ? inArray(market.marketType, filters.marketType) : undefined,
    filters.from ? gte(event.startTime, filters.from) : undefined,
    filters.to ? lte(event.startTime, filters.to) : undefined,
  )
}

// Points are recomputed rather than read from pick.points, which holds the rule in force at settlement.
export function deriveStatusAndPoints(
  pickRow: { outcomeIndex: number; priceAtPick: string; settledStatus: 'won' | 'lost' | null },
  marketRow: { status: 'scheduled' | 'closed' | 'resolved'; resolvedOutcomeIndex: number | null },
  eventRow: { startTime: Date },
): { status: PickOutcomeStatus; points: number | null } {
  if (pickRow.settledStatus !== null) {
    return { status: pickRow.settledStatus, points: calculatePoints(Number(pickRow.priceAtPick), pickRow.settledStatus === 'won') }
  }
  return scorePick({
    outcomeIndex: pickRow.outcomeIndex,
    priceAtPick: Number(pickRow.priceAtPick),
    marketStatus: marketRow.status,
    resolvedOutcomeIndex: marketRow.resolvedOutcomeIndex,
    eventStartTime: eventRow.startTime,
  })
}

// Status isn't stored for unsettled picks, so status filtering, sorting and paging happen in JS.
export async function listMyPicks(userId: string, params: ListMyPicksParams): Promise<ListMyPicksResult> {
  const db = getDb()
  const rows = await db
    .select({
      pick,
      market,
      event,
      teamAName: teamA.name,
      teamBName: teamB.name,
      teamALogoUrl: teamA.logoUrl,
      teamAColor: teamA.color,
      teamBLogoUrl: teamB.logoUrl,
      teamBColor: teamB.color,
    })
    .from(pick)
    .innerJoin(market, eq(pick.marketId, market.id))
    .innerJoin(event, eq(market.eventId, event.id))
    .innerJoin(teamA, eq(event.teamAId, teamA.id))
    .innerJoin(teamB, eq(event.teamBId, teamB.id))
    .where(buildPicksFilter(userId, params))
    .orderBy(desc(event.startTime))

  let results: PickResult[] = rows.map((row) => ({
    pick: row.pick,
    market: row.market,
    event: {
      ...row.event,
      teamAName: row.teamAName,
      teamBName: row.teamBName,
      teamALogoUrl: row.teamALogoUrl,
      teamAColor: row.teamAColor,
      teamBLogoUrl: row.teamBLogoUrl,
      teamBColor: row.teamBColor,
    },
    ...deriveStatusAndPoints(row.pick, row.market, row.event),
  }))

  // Stats ignore the status filter — a "won"-only view would always show a 100% win rate.
  const stats = computeStats(results)

  if (params.status?.length) {
    const statusSet = new Set(params.status)
    results = results.filter((result) => statusSet.has(result.status))
  }

  const dir = params.sortDir === 'asc' ? 1 : -1
  results = results.sort((a, b) => {
    if (params.sortBy === 'points') {
      return ((a.points ?? 0) - (b.points ?? 0)) * dir
    }
    if (params.sortBy === 'odds') {
      return (Number(a.pick.priceAtPick) - Number(b.pick.priceAtPick)) * dir
    }
    return (a.event.startTime.getTime() - b.event.startTime.getTime()) * dir
  })

  const total = results.length
  const start = (params.page - 1) * params.limit
  const page = results.slice(start, start + params.limit)

  return { picks: page, total, stats }
}

export interface PicksAnalyticsFilters {
  league?: string[]
  marketType?: Array<'moneyline' | 'spreads' | 'totals'>
  from?: Date
  to?: Date
}

export interface PicksAnalytics {
  pointsOverTime: ReturnType<typeof pointsOverTime>
  byLeague: ReturnType<typeof breakdownBy>
  byMarketType: ReturnType<typeof breakdownBy>
}

// Not filtered on settledStatus in SQL — resolved picks can be scored live before settlement caches them.
export async function getPicksAnalytics(userId: string, filters: PicksAnalyticsFilters): Promise<PicksAnalytics> {
  const db = getDb()
  const rows = await db
    .select({
      pick,
      market,
      event,
      leagueId: league.id,
      leagueName: league.name,
    })
    .from(pick)
    .innerJoin(market, eq(pick.marketId, market.id))
    .innerJoin(event, eq(market.eventId, event.id))
    .innerJoin(league, eq(event.leagueId, league.id))
    .where(buildPicksFilter(userId, filters))

  const settled = rows
    .map((row) => ({ ...deriveStatusAndPoints(row.pick, row.market, row.event), row }))
    .filter(
      (scored): scored is { status: 'won' | 'lost'; points: number; row: (typeof rows)[number] } =>
        scored.status === 'won' || scored.status === 'lost',
    )
    .map(({ status, points, row }) => ({
      points,
      isCorrect: status === 'won',
      eventStartTime: row.event.startTime,
      leagueId: row.leagueId,
      leagueName: row.leagueName,
      marketType: row.market.marketType,
    }))

  return {
    pointsOverTime: pointsOverTime(settled),
    byLeague: breakdownBy(settled, (row) => ({ key: row.leagueId, label: row.leagueName })),
    byMarketType: breakdownBy(settled, (row) => ({ key: row.marketType, label: row.marketType })),
  }
}
