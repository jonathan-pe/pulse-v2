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
