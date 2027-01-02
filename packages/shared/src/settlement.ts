import type { MarketStatus, SettledStatus } from './domain.js'
import { calculatePoints } from './points.js'

export type ScoredPick =
  | { status: 'upcoming' | 'pending'; points: null }
  | { status: SettledStatus; points: number }

export function isSettled<T extends { status: string }>(scored: T): scored is T & { status: SettledStatus; points: number } {
  return scored.status === 'won' || scored.status === 'lost'
}

export function scoreSettledPick(priceAtPick: number, status: SettledStatus): ScoredPick {
  return { status, points: calculatePoints(priceAtPick, status === 'won') }
}

export function scorePick(input: {
  outcomeIndex: number
  priceAtPick: number
  marketStatus: MarketStatus
  resolvedOutcomeIndex: number | null
  eventStartTime: Date
  now?: Date
}): ScoredPick {
  const now = input.now ?? new Date()

  if (input.marketStatus === 'scheduled' && now < input.eventStartTime) {
    return { status: 'upcoming', points: null }
  }
  if (input.marketStatus !== 'resolved' || input.resolvedOutcomeIndex === null) {
    return { status: 'pending', points: null }
  }
  return scoreSettledPick(input.priceAtPick, input.outcomeIndex === input.resolvedOutcomeIndex ? 'won' : 'lost')
}
