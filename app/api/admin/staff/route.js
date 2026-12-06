import { query } from '@/lib/db.js'
import { json, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
// Usernames only. The passwords are hashed and cannot be read back, which is
// the point of hashing them.
export const GET = handler(async request => {
  const { error } = requireRole(request, 'couple'); if (error) return error
  const { rows } = await query('SELECT role, username, updated_at FROM staff ORDER BY role')
  return json(rows.map(r => ({ role: r.role, username: r.username, updatedAt: r.updated_at })))
})
