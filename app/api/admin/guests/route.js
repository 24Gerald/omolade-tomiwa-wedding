import { query } from '@/lib/db.js'
import { listGuests, guestShape, makeCode } from '@/lib/guests-server.js'
import { json, fail, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'

export const GET = handler(async request => {
  const { error } = requireRole(request, 'couple'); if (error) return error
  return json(await listGuests())
})

export const POST = handler(async request => {
  const { error } = requireRole(request, 'couple'); if (error) return error
  const { name, email, phone, entryPoint, afterparty } = await request.json().catch(() => ({}))
  if (!name || !['church', 'reception', 'afterparty'].includes(entryPoint))
    return fail(400, 'name and a valid entryPoint are required')
  const { rows } = await query(
    `INSERT INTO guests (code, name, email, phone, entry_point, afterparty)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [makeCode(), String(name).trim(), email || null, phone || null, entryPoint,
     entryPoint === 'afterparty' ? true : afterparty !== false])
  return json(guestShape(rows[0]), 201)
})
