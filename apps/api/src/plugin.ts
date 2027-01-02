import type { FastifyPluginAsync } from 'fastify'
import authRoutes from './routes/api/auth/index.js'
import ingestRoutes from './routes/api/ingest/polymarket.js'
import marketsRoutes from './routes/api/markets/index.js'
import picksRoutes from './routes/api/picks/index.js'

// No @fastify/autoload (Vercel doesn't bundle it, see apps/api/CLAUDE.md); `fastify start` requires both params.
const app: FastifyPluginAsync = async (fastify, _opts) => {
  fastify.get('/', async () => ({ root: true }))
  await fastify.register(authRoutes, { prefix: '/api/auth' })
  await fastify.register(ingestRoutes, { prefix: '/api/ingest' })
  await fastify.register(marketsRoutes, { prefix: '/api/markets' })
  await fastify.register(picksRoutes, { prefix: '/api/picks' })
}

export default app
