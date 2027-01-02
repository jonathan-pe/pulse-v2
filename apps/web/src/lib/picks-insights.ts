import type { GroupBreakdown } from "@pulse/shared"

const MIN_PICKS = 5

function rankedByPoints(groups: GroupBreakdown[]): GroupBreakdown[] {
  const ranked = groups.filter((g) => g.count >= MIN_PICKS).toSorted((a, b) => b.points - a.points)
  return ranked.length >= 2 ? ranked : []
}

export function leagueInsight(groups: GroupBreakdown[]): string | null {
  const best = rankedByPoints(groups)[0]
  return best && best.points > 0 ? `${best.label} earns you the most` : null
}

export function marketInsight(groups: GroupBreakdown[]): string | null {
  const ranked = rankedByPoints(groups)
  const worst = ranked.at(-1)
  if (worst && worst.points < 0) return `${worst.label} cost you the most`
  const best = ranked[0]
  return best && best.points > 0 ? `${best.label} earn you the most` : null
}
