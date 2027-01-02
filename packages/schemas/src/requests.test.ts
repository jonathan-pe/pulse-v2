import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPickSchema, listPicksQuerySchema } from './requests.js'

const defaults = { page: 1, limit: 20, sortBy: 'date', sortDir: 'desc', status: [] }

test('an empty query gets the defaults', () => {
  assert.deepEqual(listPicksQuerySchema.parse({}), defaults)
})

test('bad query values fall back instead of failing', () => {
  const bad = { page: '-2', limit: '500', sortBy: 'id', sortDir: 'up', status: 'nope', marketType: 'props', from: 'soon', league: ['nba', 'nfl'] }
  const parsed = listPicksQuerySchema.parse(bad)
  assert.deepEqual({ ...parsed }, { ...defaults, marketType: undefined, from: undefined, league: undefined })
})

test('status is a comma-separated list', () => {
  assert.deepEqual(listPicksQuerySchema.parse({ status: 'won,lost,nope' }).status, ['won', 'lost'])
})

test('a pick needs a market and a side of 0 or 1', () => {
  assert.equal(createPickSchema.safeParse({ marketId: 'm1', outcomeIndex: 1 }).success, true)
  assert.equal(createPickSchema.safeParse({ marketId: 'm1', outcomeIndex: 2 }).success, false)
  assert.equal(createPickSchema.safeParse(undefined).success, false)
})
