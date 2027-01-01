import { test } from 'node:test'
import * as assert from 'node:assert'
import { calculateLossPoints, calculateWinPoints } from '@pulse/shared'
import { deriveStatusAndPoints } from '../../src/lib/picks.js'

const resolved = { status: 'resolved' as const, resolvedOutcomeIndex: 0 }
const played = { startTime: new Date('2026-09-01T00:00:00Z') }

test('settled picks are scored by the current rule, not the points stored at settlement', () => {
  const stored = { outcomeIndex: 0, priceAtPick: '0.25', points: '40' }
  assert.deepStrictEqual(deriveStatusAndPoints({ ...stored, settledStatus: 'won' }, resolved, played), {
    status: 'won',
    points: calculateWinPoints(0.25),
  })
  assert.deepStrictEqual(deriveStatusAndPoints({ ...stored, settledStatus: 'lost' }, resolved, played), {
    status: 'lost',
    points: calculateLossPoints(0.25),
  })
})
