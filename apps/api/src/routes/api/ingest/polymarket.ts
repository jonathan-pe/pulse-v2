import type { FastifyPluginAsync } from 'fastify'
import { getLeagues, ingestLeague } from '../../../lib/ingestion/polymarket.js'

const ingestPolymarketRoute: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (request, reply) => {
    const secret = process.env.INGEST_SECRET
    if (!secret || request.headers.authorization !== `Bearer ${secret}`) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }
  })

  // The league-less form is for manual/local testing only; the production cron calls one league at a time.
  fastify.post<{ Params: { league?: string } }>('/:league?', async (request, reply) => {
    const leagues = await getLeagues(request.params.league)
    if (leagues.length === 0) {
      return reply.status(404).send({ error: `Unknown league: ${request.params.league}` })
    }

    const failed: string[] = []
    for (const league of leagues) {
      try {
        await ingestLeague(league)
      } catch (error) {
        fastify.log.error({ league: league.id, err: error }, 'ingestion failed')
        failed.push(league.id)
      }
    }
    return reply.status(failed.length > 0 ? 500 : 200).send({ ok: failed.length === 0, failed })
  })
}

export default ingestPolymarketRoute
