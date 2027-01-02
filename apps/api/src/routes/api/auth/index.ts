import { type FastifyPluginAsync } from 'fastify'
import type { Response as UndiciResponse } from 'undici-types'
import { auth } from '../../../lib/auth.js'
import { toWebHeaders } from '../../../lib/request-headers.js'

const authRoutes: FastifyPluginAsync = async (fastify): Promise<void> => {
  fastify.route({
    method: ['GET', 'POST'],
    url: '/*',
    async handler(request, reply) {
      try {
        const req = new Request(new URL(request.url, `http://${request.headers.host}`), {
          method: request.method,
          headers: await toWebHeaders(request),
          ...(request.body ? { body: JSON.stringify(request.body) } : {}),
        })

        // Vercel's build sandbox resolves an incomplete global Response type.
        const response = (await auth.handler(req)) as unknown as UndiciResponse

        reply.status(response.status)
        response.headers.forEach((value, key) => reply.header(key, value))
        return reply.send(response.body ? await response.text() : null)
      } catch (error) {
        fastify.log.error(error, 'better-auth handler error')
        return reply.status(500).send({
          error: 'Internal authentication error',
          code: 'AUTH_FAILURE',
        })
      }
    },
  })
}

export default authRoutes
