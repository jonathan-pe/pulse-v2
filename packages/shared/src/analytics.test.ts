import { test } from 'node:test'
import assert from 'node:assert/strict'
import { breakdownBy, pointsOverTime, type SettledPickForAnalytics } from './analytics.js'

function pick(overrides: Partial<SettledPickForAnalytics> = {}): SettledPickForAnalytics {
  return {
    points: 0,
    isCorrect: true,
    eventStartTime: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

test('pointsOverTime is empty for no picks', () => {
  assert.deepEqual(pointsOverTime([]), [])
})

test('pointsOverTime sorts chronologically and accumulates regardless of input order', () => {
  const result = pointsOverTime([
    pick({ points: 5, eventStartTime: new Date('2026-01-03T00:00:00Z') }),
    pick({ points: 3, eventStartTime: new Date('2026-01-01T00:00:00Z') }),
    pick({ points: -2, eventStartTime: new Date('2026-01-02T00:00:00Z') }),
  ])
  assert.deepEqual(
    result.map((r) => r.cumulativePoints),
    [3, 1, 6],
  )
})

test('breakdownBy groups by an arbitrary key and totals win/loss/points', () => {
  const result = breakdownBy(
    [
      pick({ points: 4, isCorrect: true }),
      pick({ points: -2, isCorrect: false }),
      pick({ points: 6, isCorrect: true }),
    ],
    () => ({ key: 'nba', label: 'NBA' }),
  )
  assert.deepEqual(result, [{ key: 'nba', label: 'NBA', count: 3, won: 2, lost: 1, winRate: 2 / 3, points: 8 }])
})
