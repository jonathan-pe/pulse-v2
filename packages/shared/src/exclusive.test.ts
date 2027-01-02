import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cannotHoldBoth } from './exclusive.js'

const moneyline = { eventId: 'e1', marketId: 'm1', marketType: 'moneyline' } as const
const spread = { eventId: 'e1', marketId: 'm2', marketType: 'spreads' } as const
const otherSpread = { eventId: 'e1', marketId: 'm3', marketType: 'spreads' } as const
const total = { eventId: 'e1', marketId: 'm4', marketType: 'totals' } as const

test('moneyline and spread on the same game exclude each other', () => {
  assert.equal(cannotHoldBoth(moneyline, spread), true)
  assert.equal(cannotHoldBoth(spread, moneyline), true)
})

test('two spread lines on the same game exclude each other', () => {
  assert.equal(cannotHoldBoth(spread, otherSpread), true)
})

test('a total goes with either', () => {
  assert.equal(cannotHoldBoth(total, moneyline), false)
  assert.equal(cannotHoldBoth(total, spread), false)
})

test('different games and the same market never conflict', () => {
  assert.equal(cannotHoldBoth(moneyline, { ...spread, eventId: 'e2' }), false)
  assert.equal(cannotHoldBoth(moneyline, moneyline), false)
})
