import type { MarketType } from './domain.js'

export const WINNER_MARKET_TYPES: readonly MarketType[] = ['moneyline', 'spreads']

interface GameMarket {
  eventId: string
  marketId: string
  marketType: MarketType
}

export function isWinnerMarket(marketType: MarketType): boolean {
  return WINNER_MARKET_TYPES.includes(marketType)
}

export function cannotHoldBoth(a: GameMarket, b: GameMarket): boolean {
  return (
    a.eventId === b.eventId &&
    a.marketId !== b.marketId &&
    isWinnerMarket(a.marketType) &&
    isWinnerMarket(b.marketType)
  )
}
