export interface SettledPickForAnalytics {
  points: number
  isCorrect: boolean
  // Kickoff, not settledAt — settledAt is null for picks scored live before settlement.
  eventStartTime: Date
}

export interface PointsOverTimePoint {
  date: string
  points: number
  cumulativePoints: number
}

export function pointsOverTime(picks: SettledPickForAnalytics[]): PointsOverTimePoint[] {
  const sorted = [...picks].sort((a, b) => a.eventStartTime.getTime() - b.eventStartTime.getTime())
  let running = 0
  return sorted.map((pick) => {
    running += pick.points
    return { date: pick.eventStartTime.toISOString(), points: pick.points, cumulativePoints: running }
  })
}

export interface GroupBreakdown {
  key: string
  label: string
  count: number
  won: number
  lost: number
  winRate: number
  points: number
}

export function breakdownBy<T extends SettledPickForAnalytics>(
  picks: T[],
  keyOf: (pick: T) => { key: string; label: string },
): GroupBreakdown[] {
  const groups = new Map<string, { label: string; picks: T[] }>()
  for (const pick of picks) {
    const { key, label } = keyOf(pick)
    const group = groups.get(key)
    if (group) {
      group.picks.push(pick)
    } else {
      groups.set(key, { label, picks: [pick] })
    }
  }

  return [...groups.entries()].map(([key, { label, picks }]) => {
    const won = picks.filter((pick) => pick.isCorrect).length
    return {
      key,
      label,
      count: picks.length,
      won,
      lost: picks.length - won,
      winRate: won / picks.length,
      points: picks.reduce((sum, pick) => sum + pick.points, 0),
    }
  })
}
