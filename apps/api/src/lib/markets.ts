import { and, eq, exists, gt, sql } from 'drizzle-orm'
import type { EventWithMarkets } from '@pulse/schemas'
import { getDb } from '../db/index.js'
import { event, market, pick, type team } from '../db/schema.js'

export const teamSummaryColumns = { name: true, logoUrl: true, color: true, record: true } as const satisfies Partial<
  Record<keyof typeof team.$inferSelect, true>
>

export async function listOpenEvents(userId: string | undefined): Promise<EventWithMarkets[]> {
  const db = getDb()
  const isOpen = eq(market.status, 'scheduled')

  const rows = await db.query.event.findMany({
    columns: { id: true, title: true, startTime: true, leagueId: true, volume: true, isLive: true, lastSyncedAt: true },
    where: and(
      gt(event.startTime, new Date()),
      exists(db.select({ one: sql`1` }).from(market).where(and(eq(market.eventId, event.id), isOpen))),
    ),
    orderBy: event.startTime,
    with: {
      teamA: { columns: teamSummaryColumns },
      teamB: { columns: teamSummaryColumns },
      markets: {
        columns: {
          id: true,
          marketType: true,
          line: true,
          outcomeAName: true,
          outcomeAPrice: true,
          outcomeBName: true,
          outcomeBPrice: true,
          volume: true,
        },
        where: isOpen,
        with: {
          picks: { columns: { outcomeIndex: true, priceAtPick: true }, where: userId ? eq(pick.userId, userId) : sql`false` },
        },
      },
    },
  })

  return rows.map(({ markets, startTime, lastSyncedAt, ...row }) => ({
    event: { ...row, startTime: startTime.toISOString(), lastSyncedAt: lastSyncedAt.toISOString() },
    markets: markets.map(({ picks, ...fields }) => ({ ...fields, yourPick: picks[0] ?? null })),
  }))
}
