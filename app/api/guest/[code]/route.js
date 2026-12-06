import { findGuestByCode } from '@/lib/guests-server.js'
import { json, fail, handler } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
// One row by exact code. No listing, no prefix search, no count — a reception
// guest must not be able to discover that the church exists.
export const GET = handler(async (_req, { params }) => {
  const { code } = await params
  const guest = await findGuestByCode(code)
  return guest ? json(guest) : fail(404, 'No invitation with that code')
})
