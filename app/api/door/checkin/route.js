import { query } from '@/lib/db.js'
import { json, fail, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
export const POST = handler(async request => {
  const { session, error } = requireRole(request, 'usher', 'couple'); if (error) return error
  const { guestId, door, result, override } = await request.json().catch(() => ({}))
  if (!['church', 'reception', 'afterparty'].includes(door) || !['admitted', 'refused'].includes(result))
    return fail(400, 'door and result are required')
  const { rows } = await query(
    `INSERT INTO checkins (guest_id, door, result, override, scanned_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING guest_id, door, result, override, at`,
    [guestId || null, door, result, !!override, session.username])
  return json(rows[0], 201)
})
