import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHmac } from 'node:crypto'
import { promisify } from 'node:util'
import { query } from './db.js'

const scrypt = promisify(_scrypt)

// Signing key for session tokens. Set SESSION_SECRET in deployment; without it
// a fresh key is made at boot, which simply means everyone signs in again
// after a restart.
const SECRET = process.env.SESSION_SECRET || randomBytes(32).toString('hex')
const DAY = 86_400_000

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const key = await scrypt(password, salt, 64)
  return `scrypt:${salt}:${key.toString('hex')}`
}

async function verifyPassword(password, stored) {
  const [scheme, salt, hex] = String(stored).split(':')
  if (scheme !== 'scrypt' || !salt || !hex) return false
  const key = await scrypt(password, salt, 64)
  const expected = Buffer.from(hex, 'hex')
  return key.length === expected.length && timingSafeEqual(key, expected)
}

const sign = payload => {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${createHmac('sha256', SECRET).update(body).digest('base64url')}`
}

export function readToken(token) {
  const [body, mac] = String(token || '').split('.')
  if (!body || !mac) return null
  const expected = createHmac('sha256', SECRET).update(body).digest('base64url')
  // Compare as buffers of equal length, or bail.
  const a = Buffer.from(mac), b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
    return payload.exp > Date.now() ? payload : null
  } catch { return null }
}

/** Check a username and password against the staff table. */
export async function signIn(username, password) {
  const { rows } = await query(
    'SELECT role, username, password_hash FROM staff WHERE username = $1', [String(username || '').trim().toLowerCase()])
  const row = rows[0]
  // Hash anyway when the user is unknown, so a missing account and a wrong
  // password take the same time to answer.
  const ok = await verifyPassword(password, row?.password_hash || 'scrypt:00:00')
  if (!row || !ok) return null
  return { token: sign({ role: row.role, username: row.username, exp: Date.now() + DAY }), role: row.role, username: row.username }
}

/** Express middleware: require a signed token, optionally of a given role. */
export const requireRole = (...roles) => (req, res, next) => {
  const session = readToken((req.headers.authorization || '').replace(/^Bearer /i, ''))
  if (!session) return res.status(401).json({ error: 'Sign in first' })
  if (roles.length && !roles.includes(session.role)) return res.status(403).json({ error: 'Not for this login' })
  req.session = session
  next()
}
