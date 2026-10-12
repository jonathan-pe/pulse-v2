import { type FastifyPluginAsync } from 'fastify'
import type { Response as UndiciResponse } from 'undici-types'
import { auth } from '../../../lib/auth.js'

// Dynamic import: Vercel's CJS bundle can't require() the ESM-only better-auth/node (ERR_REQUIRE_ESM).
const fromNodeHeadersPromise = import('better-auth/node').then((m) => m.fromNodeHeaders)

const authRoutes: FastifyPluginAsync = async (fastify): Promise<void> => {
  fastify.route({
    method: ['GET', 'POST'],
    url: '/*',
    async handler(request, reply) {
      try {
        const fromNodeHeaders = await fromNodeHeadersPromise
        const url = new URL(request.url, `http://${request.headers.host}`)
        const headers = fromNodeHeaders(request.headers)

        const req = new Request(url.toString(), {
          method: request.method,
          headers,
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
