import type { FastifyRequest } from 'fastify'

// Dynamic import: Vercel's CJS bundle can't require() the ESM-only better-auth/node (ERR_REQUIRE_ESM).
const betterAuthNode = import('better-auth/node')

export async function toWebHeaders(request: FastifyRequest): Promise<Headers> {
  const { fromNodeHeaders } = await betterAuthNode
  return fromNodeHeaders(request.headers)
}
