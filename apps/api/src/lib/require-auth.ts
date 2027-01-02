import type { FastifyReply, FastifyRequest } from 'fastify'
import { auth } from './auth.js'
import { toWebHeaders } from './request-headers.js'

declare module 'fastify' {
  interface FastifyRequest {
    user?: { id: string; email: string; name: string }
  }
}

export async function optionalAuth(request: FastifyRequest) {
  const session = await auth.api.getSession({ headers: await toWebHeaders(request) })
  request.user = session?.user
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  await optionalAuth(request)
  if (!request.user) {
    return reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHENTICATED' })
  }
}
