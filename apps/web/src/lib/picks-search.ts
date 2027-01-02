import { MARKET_TYPES, PICK_STATUSES, type MarketType, type PickStatus } from '@pulse/shared'

const SORT_FIELDS = ['date', 'points', 'odds'] as const
export type SortField = (typeof SORT_FIELDS)[number]

/** The My Picks URL. Anything left out is at its default. */
export interface MyPicksSearch {
  page?: number
  sortBy?: SortField
  sortDir?: 'asc'
  status?: PickStatus
  league?: string
  marketType?: MarketType
  from?: string
  to?: string
}

export const NO_FILTERS = {
  league: undefined,
  marketType: undefined,
  status: undefined,
  from: undefined,
  to: undefined,
} satisfies Partial<MyPicksSearch>

export function hasActiveFilters(search: MyPicksSearch): boolean {
  return Object.keys(NO_FILTERS).some((key) => search[key as keyof typeof NO_FILTERS] !== undefined)
}

function oneOf<T extends string>(options: readonly T[], value: unknown): T | undefined {
  return options.find((option) => option === value)
}

function calendarDate(value: unknown): string | undefined {
  return typeof value === 'string' && !Number.isNaN(Date.parse(`${value}T00:00`)) ? value : undefined
}

export function validateMyPicksSearch(search: Record<string, unknown>): MyPicksSearch {
  const page = Math.floor(Number(search.page))
  const sortBy = oneOf(SORT_FIELDS, search.sortBy)
  return {
    page: page > 1 ? page : undefined,
    sortBy: sortBy === 'date' ? undefined : sortBy,
    sortDir: oneOf(['asc'], search.sortDir),
    status: oneOf(PICK_STATUSES, search.status),
    marketType: oneOf(MARKET_TYPES, search.marketType),
    league: typeof search.league === 'string' ? search.league : undefined,
    from: calendarDate(search.from),
    to: calendarDate(search.to),
  }
}

// The dates are whole days in the visitor's time zone, both ends included.
function dayBounds({ from, to }: MyPicksSearch) {
  return {
    from: from && new Date(`${from}T00:00`).toISOString(),
    to: to && new Date(`${to}T23:59:59.999`).toISOString(),
  }
}

export function toQueryString(search: MyPicksSearch): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...search, ...dayBounds(search) })) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params.toString()
}
