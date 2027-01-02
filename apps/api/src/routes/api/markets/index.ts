import type { FastifyPluginAsync } from 'fastify'
import type { MarketsResponse } from '@pulse/schemas'
import { listOpenEvents } from '../../../lib/markets.js'
import { optionalAuth } from '../../../lib/require-auth.js'

const marketsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: optionalAuth }, async (request): Promise<MarketsResponse> => {
    return { events: await listOpenEvents(request.user?.id) }
  })
}

export default marketsRoutes
