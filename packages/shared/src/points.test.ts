import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LOSS_MULTIPLIER, calculateWinPoints, calculateLossPoints, calculatePoints } from './points.js'

// Worked examples from docs/specs/scoring.spec.md.
const cases = [
  { p: 0.01, win: 99.5, loss: -0.9 },
  { p: 0.1, win: 30.0, loss: -3.0 },
  { p: 0.25, win: 17.3, loss: -5.2 },
  { p: 0.5, win: 10.0, loss: -9.0 },
  { p: 0.75, win: 5.8, loss: -15.6 },
  { p: 0.9, win: 3.3, loss: -27.0 },
  { p: 0.99, win: 1.0, loss: -89.5 },
]

for (const { p, win, loss } of cases) {
  test(`p=${p}: win points ≈ ${win}`, () => {
    assert.equal(Number(calculateWinPoints(p).toFixed(1)), win)
  })

  test(`p=${p}: loss points ≈ ${loss}`, () => {
    assert.equal(Number(calculateLossPoints(p).toFixed(1)), loss)
  })

  test(`p=${p}: a loss costs ${LOSS_MULTIPLIER}x what the opposite side would have won`, () => {
    assert.ok(Math.abs(calculateLossPoints(p) + LOSS_MULTIPLIER * calculateWinPoints(1 - p)) < 1e-9)
  })
}

test('calculatePoints dispatches to win/loss correctly', () => {
  assert.equal(calculatePoints(0.5, true), calculateWinPoints(0.5))
  assert.equal(calculatePoints(0.5, false), calculateLossPoints(0.5))
})

test('prices of exactly 0 or 1 still score as finite points', () => {
  for (const p of [0, 1]) {
    assert.ok(Number.isFinite(calculateWinPoints(p)))
    assert.ok(Number.isFinite(calculateLossPoints(p)))
  }
})

test('rejects p outside [0, 1]', () => {
  assert.throws(() => calculateWinPoints(1.5))
  assert.throws(() => calculateWinPoints(-0.1))
  assert.throws(() => calculateLossPoints(Number.NaN))
})
