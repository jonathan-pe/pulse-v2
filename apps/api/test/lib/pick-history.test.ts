import '../support/backend.js'
import { test } from 'node:test'
import * as assert from 'node:assert'
import { calculateLossPoints, calculateWinPoints } from '@pulse/shared'
import { scoreStoredPick } from '../../src/lib/pick-history.js'

const resolved = { status: 'resolved' as const, resolvedOutcomeIndex: 0 }
const startTime = new Date('2026-09-01T00:00:00Z')

test('a settled pick keeps its status and is scored by the current rule', () => {
  const stored = { outcomeIndex: 0, priceAtPick: '0.25' }
  assert.deepStrictEqual(scoreStoredPick({ ...stored, settledStatus: 'won' }, resolved, startTime), {
    status: 'won',
    points: calculateWinPoints(0.25),
  })
  assert.deepStrictEqual(scoreStoredPick({ ...stored, settledStatus: 'lost' }, resolved, startTime), {
    status: 'lost',
    points: calculateLossPoints(0.25),
  })
})
