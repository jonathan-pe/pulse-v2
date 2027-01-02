import type { MarketType } from '@pulse/shared'
import type { PickResult } from '@pulse/schemas'

export const MARKET_LABEL: Record<MarketType, string> = {
  moneyline: 'Moneyline',
  spreads: 'Spread',
  totals: 'Total',
}

interface OutcomeSource {
  marketType: MarketType
  line: string | null
  outcomeAName: string
  outcomeBName: string
}

// A spread's line is signed for outcome 0; outcome 1 carries the opposite sign.
export function formatSpreadLine(line: string, outcomeIndex: number): string {
  const signed = outcomeIndex === 0 ? Number(line) : -Number(line)
  return signed > 0 ? `+${signed}` : `−${Math.abs(signed)}`
}

export function describeOutcome(market: OutcomeSource, outcomeIndex: number): string {
  const name = outcomeIndex === 0 ? market.outcomeAName : market.outcomeBName
  if (market.line === null || market.marketType === 'moneyline') return name
  return `${name} ${market.marketType === 'totals' ? Number(market.line) : formatSpreadLine(market.line, outcomeIndex)}`
}

export function formatFinalScore({ market, event }: PickResult): string | null {
  const { teamAScore, teamBScore } = event
  if (teamAScore === null || teamBScore === null) return null
  return market.marketType === 'totals' ? String(teamAScore + teamBScore) : `${teamAScore}–${teamBScore}`
}

export function formatPoints(points: number): string {
  const sign = points >= 0 ? '+' : '−'
  return `${sign}${Math.abs(points).toFixed(1)}`
}

export function pointsColor(points: number): string {
  return points >= 0 ? 'text-win' : 'text-loss'
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`
}

export function formatOdds(price: string | number): string {
  return `${(Number(price) * 100).toFixed(1)}%`
}
