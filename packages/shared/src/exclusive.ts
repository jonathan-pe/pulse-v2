export const WINNER_MARKET_TYPES = ['moneyline', 'spreads'] as const

interface GameMarket {
  eventId: string
  marketId: string
  marketType: string
}

export function isWinnerMarket(marketType: string): boolean {
  return (WINNER_MARKET_TYPES as readonly string[]).includes(marketType)
}

export function cannotHoldBoth(a: GameMarket, b: GameMarket): boolean {
  return (
    a.eventId === b.eventId &&
    a.marketId !== b.marketId &&
    isWinnerMarket(a.marketType) &&
    isWinnerMarket(b.marketType)
  )
}
