import { ne, eq, and, gte, lte, isNull } from 'drizzle-orm'
import { getDb } from '../../db/index.js'
import { league, team, event, market } from '../../db/schema.js'
import { settlePicksForMarket } from '../picks.js'
import {
  fetchGammaEvents,
  fetchGammaEventsByIds,
  fetchGammaMarketsByIds,
  fetchGammaTeams,
  isInScopeMarketType,
  matchGammaTeam,
  parseOutcomes,
  type GammaEvent,
  type GammaMarket,
  type GammaTeam,
} from '../polymarket/gamma-client.js'

const PAGE_SIZE = 100

// Gamma has no date filter and keeps season-long markets open for months, so writes are bounded here.
const DISCOVERY_WINDOW_DAYS = 14

function isWithinDiscoveryWindow(gameStartTime: string | null): boolean {
  if (gameStartTime === null) return false
  const cutoff = Date.now() + DISCOVERY_WINDOW_DAYS * 24 * 60 * 60 * 1000
  return new Date(gameStartTime).getTime() <= cutoff
}

// Stops rechecking markets Polymarket never resolves (postponed games, stuck oracles).
const RECHECK_MAX_AGE_DAYS = 3

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size))
  return chunks
}

// Omits keys on a miss so a transient lookup failure can't blank out previously resolved fields.
function gammaTeamFields(gammaTeam: GammaTeam | null) {
  return gammaTeam ? { logoUrl: gammaTeam.logo, color: gammaTeam.color, record: gammaTeam.record } : {}
}

// Never invalidated: each Vercel invocation is a single ingestion run.
const gammaTeamsCache = new Map<string, Promise<GammaTeam[]>>()

function getGammaTeams(polymarketTagSlug: string): Promise<GammaTeam[]> {
  let promise = gammaTeamsCache.get(polymarketTagSlug)
  if (!promise) {
    promise = fetchGammaTeams(polymarketTagSlug)
    gammaTeamsCache.set(polymarketTagSlug, promise)
  }
  return promise
}

async function upsertTeam(leagueRow: { id: string; polymarketTagSlug: string }, name: string): Promise<string> {
  const db = getDb()
  const gammaTeams = await getGammaTeams(leagueRow.polymarketTagSlug)
  const gammaTeam = matchGammaTeam(gammaTeams, name)
  const [row] = await db
    .insert(team)
    .values({ leagueId: leagueRow.id, name, ...gammaTeamFields(gammaTeam) })
    .onConflictDoUpdate({
      target: [team.leagueId, team.name],
      set: { name, ...gammaTeamFields(gammaTeam) },
    })
    .returning({ id: team.id })
  return row.id
}

function parseScore(raw: string | null | undefined): { teamAScore: number; teamBScore: number } | null {
  if (!raw) return null
  const parts = raw.split('-')
  if (parts.length !== 2) return null
  const teamAScore = Number(parts[0])
  const teamBScore = Number(parts[1])
  if (!Number.isFinite(teamAScore) || !Number.isFinite(teamBScore)) return null
  return { teamAScore, teamBScore }
}

function deriveMarketStatus(raw: GammaMarket): 'scheduled' | 'closed' | 'resolved' {
  if (raw.closed && raw.umaResolutionStatus === 'resolved') return 'resolved'
  if (raw.closed) return 'closed'
  return 'scheduled'
}

async function upsertEventWithMarkets(
  leagueRow: { id: string; polymarketTagSlug: string },
  raw: GammaEvent,
  markets: GammaMarket[],
) {
  const db = getDb()

  // Spread/total markets list outcomes in either order; only moneyline's order is stable.
  const moneyline = markets.find((m) => m.sportsMarketType === 'moneyline')
  if (!moneyline) return
  if (!isWithinDiscoveryWindow(moneyline.gameStartTime)) return

  const { names: moneylineNames } = parseOutcomes(moneyline)
  const teamAId = await upsertTeam(leagueRow, moneylineNames[0])
  const teamBId = await upsertTeam(leagueRow, moneylineNames[1])

  const gameStartTime = new Date(moneyline.gameStartTime!)
  const eventStatus = raw.closed ? 'closed' : 'scheduled'
  const score = parseScore(raw.score)
  const isLive = raw.live ?? false
  const [eventRow] = await db
    .insert(event)
    .values({
      externalId: raw.id,
      leagueId: leagueRow.id,
      teamAId,
      teamBId,
      title: raw.title,
      startTime: gameStartTime,
      status: eventStatus,
      volume: raw.volume == null ? '0' : String(raw.volume),
      teamAScore: score?.teamAScore ?? null,
      teamBScore: score?.teamBScore ?? null,
      isLive,
      lastSyncedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: event.externalId,
      set: {
        title: raw.title,
        startTime: gameStartTime,
        status: eventStatus,
        volume: raw.volume == null ? '0' : String(raw.volume),
        teamAScore: score?.teamAScore ?? null,
        teamBScore: score?.teamBScore ?? null,
        isLive,
        lastSyncedAt: new Date(),
      },
    })
    .returning({ id: event.id })

  for (const rawMarket of markets) {
    await upsertMarketRow(eventRow.id, rawMarket)
  }
}

async function upsertMarketRow(eventId: string, raw: GammaMarket) {
  const db = getDb()
  const { names, prices } = parseOutcomes(raw)
  const status = deriveMarketStatus(raw)
  const resolvedOutcomeIndex = status === 'resolved' ? (prices[0] > prices[1] ? 0 : 1) : null

  const [marketRow] = await db
    .insert(market)
    .values({
      externalId: raw.id,
      conditionId: raw.conditionId,
      eventId,
      marketType: raw.sportsMarketType as 'moneyline' | 'spreads' | 'totals',
      line: raw.line == null ? null : String(raw.line),
      outcomeAName: names[0],
      outcomeAPrice: String(prices[0]),
      outcomeBName: names[1],
      outcomeBPrice: String(prices[1]),
      status,
      resolvedOutcomeIndex,
      volume: raw.volumeNum == null ? '0' : String(raw.volumeNum),
      lastSyncedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: market.externalId,
      set: {
        outcomeAPrice: String(prices[0]),
        outcomeBPrice: String(prices[1]),
        status,
        resolvedOutcomeIndex,
        volume: raw.volumeNum == null ? '0' : String(raw.volumeNum),
        lastSyncedAt: new Date(),
      },
    })
    .returning({ id: market.id })

  // Markets that resolve after their first sync are settled by recheckUnresolvedMarkets.
  if (status === 'resolved' && resolvedOutcomeIndex !== null) {
    await settlePicksForMarket(marketRow.id, resolvedOutcomeIndex)
  }
}

async function discoverLeague(leagueRow: { id: string; polymarketTagSlug: string }) {
  let offset = 0
  while (true) {
    const events = await fetchGammaEvents({
      tagSlug: leagueRow.polymarketTagSlug,
      closed: false,
      limit: PAGE_SIZE,
      offset,
    })
    if (events.length === 0) break

    for (const raw of events) {
      const inScopeMarkets = raw.markets.filter(isInScopeMarketType)
      if (inScopeMarkets.length === 0) continue
      await upsertEventWithMarkets(leagueRow, raw, inScopeMarkets)
    }
    offset += PAGE_SIZE
  }
}

// Discovery only queries closed=false, so a resolved market is never returned by it again.
async function recheckUnresolvedMarkets(leagueId: string) {
  const db = getDb()
  const cutoff = new Date(Date.now() - RECHECK_MAX_AGE_DAYS * 24 * 60 * 60 * 1000)
  const tracked = await db
    .select({ id: market.id, externalId: market.externalId, status: market.status })
    .from(market)
    .innerJoin(event, eq(market.eventId, event.id))
    .where(and(ne(market.status, 'resolved'), eq(event.leagueId, leagueId), gte(event.startTime, cutoff)))

  for (const batch of chunk(tracked, PAGE_SIZE)) {
    const fresh = await fetchGammaMarketsByIds(batch.map((m) => m.externalId))
    const freshById = new Map(fresh.map((m) => [m.id, m]))

    for (const trackedRow of batch) {
      const raw = freshById.get(trackedRow.externalId)
      if (!raw) continue
      const status = deriveMarketStatus(raw)
      if (status === trackedRow.status) continue
      const { prices } = parseOutcomes(raw)
      const resolvedOutcomeIndex = status === 'resolved' ? (prices[0] > prices[1] ? 0 : 1) : null
      await db
        .update(market)
        .set({
          outcomeAPrice: String(prices[0]),
          outcomeBPrice: String(prices[1]),
          status,
          resolvedOutcomeIndex,
          volume: raw.volumeNum == null ? '0' : String(raw.volumeNum),
          lastSyncedAt: new Date(),
        })
        .where(eq(market.id, trackedRow.id))

      if (status === 'resolved' && resolvedOutcomeIndex !== null) {
        await settlePicksForMarket(trackedRow.id, resolvedOutcomeIndex)
      }
    }
  }
}

// Polymarket sets the event score when the game ends, usually before its markets resolve.
async function recheckEventScores(leagueId: string) {
  const db = getDb()
  const now = new Date()
  const cutoff = new Date(now.getTime() - RECHECK_MAX_AGE_DAYS * 24 * 60 * 60 * 1000)
  const tracked = await db
    .select({ id: event.id, externalId: event.externalId })
    .from(event)
    .where(and(isNull(event.teamAScore), eq(event.leagueId, leagueId), gte(event.startTime, cutoff), lte(event.startTime, now)))

  for (const batch of chunk(tracked, PAGE_SIZE)) {
    const fresh = await fetchGammaEventsByIds(batch.map((e) => e.externalId))
    const freshById = new Map(fresh.map((e) => [e.id, e]))

    for (const trackedRow of batch) {
      const raw = freshById.get(trackedRow.externalId)
      if (!raw) continue
      const score = parseScore(raw.score)
      if (!score) continue
      await db
        .update(event)
        .set({ teamAScore: score.teamAScore, teamBScore: score.teamBScore, lastSyncedAt: new Date() })
        .where(eq(event.id, trackedRow.id))
    }
  }
}

export interface LeagueIngestionResult {
  league: string
  ok: boolean
  error?: string
}

export async function getLeague(leagueId: string) {
  const db = getDb()
  const [row] = await db.select().from(league).where(eq(league.id, leagueId))
  return row ?? null
}

export async function runIngestionForLeague(leagueRow: {
  id: string
  polymarketTagSlug: string
}): Promise<LeagueIngestionResult> {
  try {
    await discoverLeague(leagueRow)
    await recheckUnresolvedMarkets(leagueRow.id)
    await recheckEventScores(leagueRow.id)
    return { league: leagueRow.id, ok: true }
  } catch (err) {
    return { league: leagueRow.id, ok: false, error: String(err) }
  }
}

export async function runIngestion(): Promise<LeagueIngestionResult[]> {
  const db = getDb()
  const leagues = await db.select().from(league)
  const results: LeagueIngestionResult[] = []
  for (const leagueRow of leagues) {
    results.push(await runIngestionForLeague(leagueRow))
  }
  return results
}
