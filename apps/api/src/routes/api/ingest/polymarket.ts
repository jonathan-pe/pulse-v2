import { type FastifyPluginAsync } from 'fastify'
import { getLeague, runIngestion, runIngestionForLeague } from '../../../lib/ingestion/polymarket.js'

const ingestPolymarketRoute: FastifyPluginAsync = async (fastify): Promise<void> => {
  fastify.addHook('preHandler', async (request, reply) => {
    const authHeader = request.headers.authorization
    if (authHeader !== `Bearer ${process.env.INGEST_SECRET}`) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }
  })

  fastify.post<{ Params: { league: string } }>('/:league', async (request, reply) => {
    const leagueRow = await getLeague(request.params.league)
    if (!leagueRow) {
      return reply.status(404).send({ error: `Unknown league: ${request.params.league}` })
    }
    const result = await runIngestionForLeague(leagueRow)
    if (!result.ok) {
      fastify.log.error({ league: result.league, error: result.error }, 'ingestion failed')
      return reply.status(500).send({ ok: false, result })
    }
    return reply.send({ ok: true, result })
  })

  // Manual/local testing only — the production cron calls the per-league route.
  fastify.post('/', async (_request, reply) => {
    const results = await runIngestion()
    const failed = results.filter((result) => !result.ok)
    if (failed.length > 0) {
      for (const result of failed) {
        fastify.log.error({ league: result.league, error: result.error }, 'ingestion failed')
      }
      return reply.status(500).send({ ok: false, results })
    }
    return reply.send({ ok: true, results })
  })
}

export default ingestPolymarketRoute
