import { query } from '@/lib/db.js'
import { json, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
export const GET = handler(async (request, { params }) => {
  const { error } = requireRole(request, 'usher', 'couple'); if (error) return error
  const { door } = await params
  const { rows } = await query(
    'SELECT guest_id, door, result, override, at FROM checkins WHERE door = $1 ORDER BY at', [door])
  return json(rows.map(r => ({ guestId: r.guest_id, door: r.door, result: r.result, override: r.override, at: r.at })))
})
