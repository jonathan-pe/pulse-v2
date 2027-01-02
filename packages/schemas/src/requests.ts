import { z } from 'zod'
import { MARKET_TYPES, PICK_STATUSES, type PickStatus } from '@pulse/shared'

const isPickStatus = (value: string): value is PickStatus => (PICK_STATUSES as readonly string[]).includes(value)

// Query strings come from shareable URLs, so a bad value falls back to its default instead of failing the page.
export const picksFilterSchema = z.object({
  league: z.string().min(1).optional().catch(undefined),
  marketType: z.enum(MARKET_TYPES).optional().catch(undefined),
  from: z.coerce.date().optional().catch(undefined),
  to: z.coerce.date().optional().catch(undefined),
})
export type PicksFilter = z.infer<typeof picksFilterSchema>

export const listPicksQuerySchema = picksFilterSchema.extend({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(50).catch(20),
  sortBy: z.enum(['date', 'points', 'odds']).catch('date'),
  sortDir: z.enum(['asc', 'desc']).catch('desc'),
  /** Comma-separated; empty means every status. */
  status: z
    .string()
    .transform((value) => value.split(',').filter(isPickStatus))
    .catch([]),
})
export type ListPicksQuery = z.infer<typeof listPicksQuerySchema>

export const createPickSchema = z.object({
  marketId: z.string().min(1),
  outcomeIndex: z.literal([0, 1]),
})
