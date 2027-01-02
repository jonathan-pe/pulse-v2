import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scorePick } from './settlement.js'
import { calculateWinPoints, calculateLossPoints } from './points.js'

const now = new Date('2025-01-01T00:00:00Z')
const future = new Date('2030-01-01T00:00:00Z')
const past = new Date('2020-01-01T00:00:00Z')

const base = { outcomeIndex: 0, priceAtPick: 0.4, resolvedOutcomeIndex: null, eventStartTime: past, now }
const unsettled = (status: 'upcoming' | 'pending') => ({ status, points: null })

test('a scheduled market is upcoming until the start time, then pending', () => {
  const scheduled = { ...base, marketStatus: 'scheduled' } as const
  assert.deepEqual(scorePick({ ...scheduled, eventStartTime: future }), unsettled('upcoming'))
  assert.deepEqual(scorePick({ ...scheduled, eventStartTime: now }), unsettled('pending'))
  assert.deepEqual(scorePick({ ...scheduled, eventStartTime: past }), unsettled('pending'))
})

test('a closed market is pending, even before the start time', () => {
  assert.deepEqual(scorePick({ ...base, marketStatus: 'closed', eventStartTime: future }), unsettled('pending'))
})

test('a resolved market wins or loses with points', () => {
  const resolved = { ...base, marketStatus: 'resolved' } as const
  assert.deepEqual(scorePick({ ...resolved, resolvedOutcomeIndex: 0 }), { status: 'won', points: calculateWinPoints(0.4) })
  assert.deepEqual(scorePick({ ...resolved, resolvedOutcomeIndex: 1 }), { status: 'lost', points: calculateLossPoints(0.4) })
})

test('a market resolved without a winner stays pending', () => {
  assert.deepEqual(scorePick({ ...base, marketStatus: 'resolved' }), unsettled('pending'))
})
