import { query, SCHEMA } from '@/lib/db.js'
import { json, handler } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
export const GET = handler(async () => {
  const { rows } = await query('SELECT 1 AS ok')
  return json({ ok: rows[0].ok === 1, schema: SCHEMA })
})
