import { readFile, readdir } from 'node:fs/promises'
import { PGlite, types } from '@electric-sql/pglite'

process.env.PULSE_PG_DATABASE_URL = 'postgres://user:pass@test.invalid/db'
process.env.BETTER_AUTH_SECRET ??= 'test-secret-that-is-long-enough-for-better-auth'
process.env.BETTER_AUTH_URL ??= 'http://localhost:5173'
process.env.GOOGLE_CLIENT_ID ??= 'test'
process.env.GOOGLE_CLIENT_SECRET ??= 'test'
process.env.INGEST_SECRET = 'test-ingest-secret'
process.env.RESEND_API_KEY = 'test-resend-key'

const pg = new PGlite()

// Neon's HTTP API exchanges every value as Postgres text, so PGlite's own conversions are switched off.
const asText = Object.fromEntries(Object.values(types).filter((oid) => typeof oid === 'number').map((oid) => [oid, (value: unknown) => value]))
const asTextParsers = asText as Record<number, (value: string) => string>
const asTextSerializers = asText as Record<number, (value: unknown) => string>

interface NeonQuery {
  query: string
  params: unknown[]
}

async function runQuery(db: Pick<PGlite, 'query'>, { query, params }: NeonQuery) {
  const result = await db.query(query, params, { rowMode: 'array', parsers: asTextParsers, serializers: asTextSerializers })
  return { ...result, rowCount: result.affectedRows ?? result.rows.length, command: '' }
}

async function handleNeon(init: RequestInit | undefined) {
  const body = JSON.parse(String(init?.body)) as NeonQuery | { queries: NeonQuery[] }
  try {
    if (!('queries' in body)) return Response.json(await runQuery(pg, body))
    const results = await pg.transaction(async (tx) => {
      const all = []
      for (const query of body.queries) all.push(await runQuery(tx as unknown as PGlite, query))
      return all
    })
    return Response.json({ results })
  } catch (error) {
    return Response.json({ message: String(error) }, { status: 400 })
  }
}

/** Responses for Polymarket paths such as `/markets/1`. Lists answer on the first page only; anything unset is a 404. */
export const gamma = new Map<string, unknown>()
export const sentEmails: { to: string; text: string }[] = []

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input))
  if (url.pathname === '/sql') return handleNeon(init)
  if (url.host === 'api.resend.com') {
    sentEmails.push(JSON.parse(String(init?.body)))
    return Response.json({ id: 'email' })
  }
  if (url.host === 'gamma-api.polymarket.com') {
    if (Number(url.searchParams.get('offset')) > 0) return Response.json([])
    const body = gamma.get(url.pathname)
    return body === undefined ? new Response('', { status: 404 }) : Response.json(body)
  }
  throw new Error(`Unexpected request to ${url}`)
}

const migrations = new URL('../../../drizzle/', import.meta.url)
for (const file of (await readdir(migrations)).filter((name) => name.endsWith('.sql')).sort()) {
  await pg.exec(await readFile(new URL(file, migrations), 'utf8'))
}
