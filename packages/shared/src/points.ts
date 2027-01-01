export const POINTS_K = 10
export const LOSS_MULTIPLIER = 0.9

// Polymarket can report 0 or 1 for a near-decided market, where the rule would divide by zero.
const MIN_P = 0.0001
const MAX_P = 1 - MIN_P

function oddsRatio(p: number): number {
  if (!(p >= 0 && p <= 1)) {
    throw new RangeError(`p must be in [0, 1], got ${p}`)
  }
  const clamped = Math.min(Math.max(p, MIN_P), MAX_P)
  return (1 - clamped) / clamped
}

export function calculateWinPoints(p: number): number {
  return POINTS_K * Math.sqrt(oddsRatio(p))
}

export function calculateLossPoints(p: number): number {
  return -LOSS_MULTIPLIER * POINTS_K * Math.sqrt(1 / oddsRatio(p))
}

export function calculatePoints(p: number, isCorrect: boolean): number {
  return isCorrect ? calculateWinPoints(p) : calculateLossPoints(p)
}
