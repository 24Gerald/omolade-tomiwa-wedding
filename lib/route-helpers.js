import { readToken } from './auth.js'

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export const fail = (status, error) => json({ error }, status)

/** The signed-in staff member for this request, or null. */
export function session(request) {
  return readToken((request.headers.get('authorization') || '').replace(/^Bearer /i, ''))
}

/** Returns a session, or a Response to send instead. */
export function requireRole(request, ...roles) {
  const s = session(request)
  if (!s) return { error: fail(401, 'Sign in first') }
  if (roles.length && !roles.includes(s.role)) return { error: fail(403, 'Not for this login') }
  return { session: s }
}

/** Wraps a handler so a thrown error becomes a 500 rather than an HTML page. */
export const handler = fn => async (...args) => {
  try { return await fn(...args) }
  catch (err) { console.error(err); return fail(500, 'Something went wrong') }
}
