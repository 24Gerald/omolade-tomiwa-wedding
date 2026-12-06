import { signIn } from '@/lib/auth.js'
import { json, fail, handler } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
export const POST = handler(async request => {
  const { username, password } = await request.json().catch(() => ({}))
  const s = await signIn(username, password)
  return s ? json(s) : fail(401, 'Those credentials did not match')
})
