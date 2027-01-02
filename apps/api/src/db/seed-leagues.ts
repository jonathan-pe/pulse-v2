import { LEAGUES } from '@pulse/shared'
import { getDb } from './index.js'
import { league } from './schema.js'

for (const { id, label } of LEAGUES) {
  const fields = { name: label, polymarketTagSlug: id }
  await getDb().insert(league).values({ id, ...fields }).onConflictDoUpdate({ target: league.id, set: fields })
}
console.log(`Seeded ${LEAGUES.length} leagues.`)
