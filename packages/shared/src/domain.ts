export const MARKET_TYPES = ['moneyline', 'spreads', 'totals'] as const
export type MarketType = (typeof MARKET_TYPES)[number]

export const MARKET_STATUSES = ['scheduled', 'closed', 'resolved'] as const
export type MarketStatus = (typeof MARKET_STATUSES)[number]

export const SETTLED_STATUSES = ['won', 'lost'] as const
export type SettledStatus = (typeof SETTLED_STATUSES)[number]

export const PICK_STATUSES = ['upcoming', 'pending', ...SETTLED_STATUSES] as const
export type PickStatus = (typeof PICK_STATUSES)[number]
