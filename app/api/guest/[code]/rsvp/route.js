import { query } from '@/lib/db.js'
import { guestShape } from '@/lib/guests-server.js'
import { json, fail, handler } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
// Only the RSVP columns, only on their own row. entry_point is not theirs.
export const POST = handler(async (request, { params }) => {
  const { code } = await params
  const { answer, eventIds } = await request.json().catch(() => ({}))
  if (!['yes', 'no'].includes(answer)) return fail(400, 'answer must be yes or no')
  const events = answer === 'no' ? [] : (Array.isArray(eventIds) ? eventIds : [])
  const { rows } = await query(
    `UPDATE guests SET rsvp = $2, rsvp_events = $3, rsvp_at = now()
      WHERE code = $1 RETURNING *`, [String(code).toLowerCase(), answer, events])
  return rows[0] ? json(guestShape(rows[0])) : fail(404, 'No invitation with that code')
})
