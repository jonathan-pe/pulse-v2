import { type FastifyPluginAsync, type FastifyServerOptions } from 'fastify'
import sensible from './plugins/sensible.js'
import support from './plugins/support.js'
import root from './routes/root.js'
import authRoutes from './routes/api/auth/index.js'
import ingestRoutes from './routes/api/ingest/polymarket.js'
import picksRoutes from './routes/api/picks/index.js'

export interface AppOptions extends FastifyServerOptions {}

const options: AppOptions = {}

// No @fastify/autoload (Vercel doesn't bundle it, see apps/api/CLAUDE.md); `fastify start` requires both params.
const app: FastifyPluginAsync<AppOptions> = async (fastify, _opts): Promise<void> => {
  await fastify.register(sensible)
  await fastify.register(support)
  await fastify.register(root)
  await fastify.register(authRoutes, { prefix: '/api/auth' })
  await fastify.register(ingestRoutes, { prefix: '/api/ingest' })
  await fastify.register(picksRoutes, { prefix: '/api' })
}

export default app
export { app, options }
