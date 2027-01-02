import type { FastifyPluginAsync } from 'fastify'
import {
  createPickSchema,
  listPicksQuerySchema,
  picksFilterSchema,
  type CreatePickResponse,
  type ListPicksResponse,
  type PicksAnalytics,
} from '@pulse/schemas'
import { getPicksAnalytics, listPicks } from '../../../lib/pick-history.js'
import { deletePick, upsertPick } from '../../../lib/picks.js'
import { requireAuth } from '../../../lib/require-auth.js'

const picksRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', requireAuth)

  fastify.get('/', async (request): Promise<ListPicksResponse> => {
    return listPicks(request.user!.id, listPicksQuerySchema.parse(request.query))
  })

  fastify.get('/analytics', async (request): Promise<PicksAnalytics> => {
    return getPicksAnalytics(request.user!.id, picksFilterSchema.parse(request.query))
  })

  fastify.post('/', async (request, reply) => {
    const body = createPickSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(400).send({ error: 'marketId and outcomeIndex (0 or 1) are required' })
    }
    const result = await upsertPick(request.user!.id, body.data.marketId, body.data.outcomeIndex)
    if (!result.ok) return reply.status(result.status).send({ error: result.error })
    return { pick: result.pick } satisfies CreatePickResponse
  })

  fastify.delete<{ Params: { marketId: string } }>('/:marketId', async (request, reply) => {
    const result = await deletePick(request.user!.id, request.params.marketId)
    if (!result.ok) return reply.status(result.status).send({ error: result.error })
    return reply.status(204).send()
  })
}

export default picksRoutes
