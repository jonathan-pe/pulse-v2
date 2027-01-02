import { and, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import { WINNER_MARKET_TYPES, isWinnerMarket, type SettledStatus } from '@pulse/shared'
import { getDb } from '../db/index.js'
import { event, market, pick } from '../db/schema.js'

type Failure = { ok: false; status: 404 | 409; error: string }

// market.status lags behind the ingestion cron; startTime locks picks the moment a game starts.
async function loadOpenMarket(marketId: string) {
  const [row] = await getDb()
    .select({ market, startTime: event.startTime })
    .from(market)
    .innerJoin(event, eq(market.eventId, event.id))
    .where(eq(market.id, marketId))

  if (!row) return { ok: false, status: 404, error: 'Market not found' } satisfies Failure
  if (row.market.status !== 'scheduled' || new Date() >= row.startTime) {
    return { ok: false, status: 409, error: 'Market is locked' } satisfies Failure
  }
  return { ok: true, market: row.market } as const
}

export async function upsertPick(
  userId: string,
  marketId: string,
  outcomeIndex: 0 | 1,
): Promise<{ ok: true; pick: { priceAtPick: string } } | Failure> {
  const open = await loadOpenMarket(marketId)
  if (!open.ok) return open

  const db = getDb()
  const { eventId, marketType, outcomeAPrice, outcomeBPrice } = open.market
  const priceAtPick = outcomeIndex === 0 ? outcomeAPrice : outcomeBPrice
  const save = db
    .insert(pick)
    .values({ userId, marketId, outcomeIndex, priceAtPick })
    .onConflictDoUpdate({
      target: [pick.userId, pick.marketId],
      set: { outcomeIndex, priceAtPick, updatedAt: new Date() },
    })
    .returning({ priceAtPick: pick.priceAtPick })

  if (!isWinnerMarket(marketType)) {
    const [saved] = await save
    return { ok: true, pick: saved }
  }

  const rivalMarkets = and(
    eq(market.eventId, eventId),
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
    db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`${userId}:${eventId}`}, 0))`),
    db
      .delete(pick)
      .where(and(eq(pick.userId, userId), inArray(pick.marketId, db.select({ id: market.id }).from(market).where(rivalMarkets)))),
    save,
  ])
  return { ok: true, pick: saved }
}

export async function deletePick(userId: string, marketId: string): Promise<{ ok: true } | Failure> {
  const open = await loadOpenMarket(marketId)
  if (!open.ok) return open

  await getDb().delete(pick).where(and(eq(pick.userId, userId), eq(pick.marketId, marketId)))
  return { ok: true }
}

export async function settlePicksForMarket(marketId: string, resolvedOutcomeIndex: number): Promise<void> {
  await getDb()
    .update(pick)
    .set({
      settledStatus: sql<SettledStatus>`case when ${pick.outcomeIndex} = ${resolvedOutcomeIndex} then 'won' else 'lost' end`,
      settledAt: new Date(),
    })
    .where(and(eq(pick.marketId, marketId), isNull(pick.settledStatus)))
}
