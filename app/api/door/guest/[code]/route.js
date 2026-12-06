import { findGuestByCode } from '@/lib/guests-server.js'
import { json, fail, handler, requireRole } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
export const GET = handler(async (request, { params }) => {
  const { error } = requireRole(request, 'usher', 'couple'); if (error) return error
  const { code } = await params
  const guest = await findGuestByCode(code)
  return guest ? json(guest) : fail(404, 'No guest carries that code')
})
