import { type FastifyReply, type FastifyRequest } from 'fastify'
import { auth } from './auth.js'

// Dynamic import: Vercel's CJS bundle can't require() the ESM-only better-auth/node.
const fromNodeHeadersPromise = import('better-auth/node').then((m) => m.fromNodeHeaders)

declare module 'fastify' {
  interface FastifyRequest {
    user?: { id: string; email: string; name: string }
  }
}

async function getSessionUser(request: FastifyRequest) {
  const fromNodeHeaders = await fromNodeHeadersPromise
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) })
  return session?.user
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const user = await getSessionUser(request)
  if (!user) {
    return reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHENTICATED' })
  }
  request.user = user
}

export async function optionalAuth(request: FastifyRequest) {
  request.user = await getSessionUser(request)
}
