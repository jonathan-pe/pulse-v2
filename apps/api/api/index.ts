import type { IncomingMessage, ServerResponse } from 'node:http'
import Fastify from 'fastify'
import app, { options } from '../src/plugin.js'

// Bypasses Vercel's Fastify preset, whose entrypoint detection fails intermittently — see apps/api/CLAUDE.md.
const fastify = Fastify({ logger: true })
const ready = fastify.register(app, options).ready()

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ready
  fastify.server.emit('request', req, res)
}
