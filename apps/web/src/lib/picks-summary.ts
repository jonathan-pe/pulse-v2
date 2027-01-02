import type { PickResult } from '@/lib/api'

export const MARKET_LABEL = {
  moneyline: 'Moneyline',
  spreads: 'Spread',
  totals: 'Total',
} as const

// Signed relative to outcome 0 of its own market; the paired outcome carries the opposite sign.
export function formatSpreadLine(line: string, outcomeIndex: number): string {
  const signed = outcomeIndex === 0 ? Number(line) : -Number(line)
  return signed > 0 ? `+${signed}` : `−${Math.abs(signed)}`
}

export function pickDescription({ market, pick }: PickResult): string {
  const outcomeName = pick.outcomeIndex === 0 ? market.outcomeAName : market.outcomeBName
  if (market.line === null || market.marketType === 'moneyline') return outcomeName
  if (market.marketType === 'totals') return `${outcomeName} ${Number(market.line)}`
  return `${outcomeName} ${formatSpreadLine(market.line, pick.outcomeIndex)}`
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

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
