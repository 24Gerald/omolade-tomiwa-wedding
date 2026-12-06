import { query } from '@/lib/db.js'
import { guestShape } from '@/lib/guests-server.js'
import { json, fail, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'

export const PATCH = handler(async (request, { params }) => {
  const { error } = requireRole(request, 'couple'); if (error) return error
  const { id } = await params
  const body = await request.json().catch(() => ({}))
  const allowed = { name: 'name', email: 'email', phone: 'phone', entryPoint: 'entry_point', afterparty: 'afterparty' }
  const sets = [], vals = []
  for (const [k, col] of Object.entries(allowed)) {
    if (k in body) { vals.push(body[k]); sets.push(`${col} = $${vals.length + 1}`) }
  }
  if (!sets.length) return fail(400, 'Nothing to change')
  const { rows } = await query(`UPDATE guests SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, [id, ...vals])
  return rows[0] ? json(guestShape(rows[0])) : fail(404, 'No such guest')
})

export const DELETE = handler(async (request, { params }) => {
  const { error } = requireRole(request, 'couple'); if (error) return error
  const { id } = await params
  await query('DELETE FROM guests WHERE id = $1', [id])
  return new Response(null, { status: 204 })
})
