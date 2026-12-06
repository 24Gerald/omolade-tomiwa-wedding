import { query } from '@/lib/db.js'
import { hashPassword } from '@/lib/auth.js'
import { json, fail, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
export const POST = handler(async (request, { params }) => {
  const { error } = requireRole(request, 'couple'); if (error) return error
  const { role } = await params
  const { password } = await request.json().catch(() => ({}))
  if (!['couple', 'usher'].includes(role)) return fail(400, 'Unknown login')
  if (!password || String(password).length < 8) return fail(400, 'Use at least 8 characters')
  const { rowCount } = await query(
    'UPDATE staff SET password_hash = $2, updated_at = now() WHERE role = $1',
    [role, await hashPassword(String(password))])
  return rowCount ? json({ role }) : fail(404, 'That login does not exist yet')
})
