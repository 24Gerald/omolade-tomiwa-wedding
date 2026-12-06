import express from 'express'
import cors from 'cors'
import { query, pool, SCHEMA } from './db.js'
import { signIn, requireRole, hashPassword } from './auth.js'

const app = express()
app.use(cors())
app.use(express.json())

const PORT = process.env.PORT || 8787

// Codes avoid look-alike characters so they survive being read aloud.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const makeCode = (n = 7) =>
  Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

const guestShape = r => ({
  id: r.id, code: r.code, name: r.name, email: r.email, phone: r.phone,
  entryPoint: r.entry_point, afterparty: r.afterparty,
  rsvp: r.rsvp, rsvpEvents: r.rsvp_events, rsvpAt: r.rsvp_at, inviteSentAt: r.invite_sent_at
})

const wrap = fn => (req, res) => fn(req, res).catch(err => {
  console.error(req.method, req.path, err.message)
  res.status(500).json({ error: 'Something went wrong' })
})

app.get('/health', wrap(async (_req, res) => {
  const { rows } = await query('SELECT 1 AS ok')
  res.json({ ok: rows[0].ok === 1, schema: SCHEMA })
}))

// ── The guest's own page ────────────────────────────────────────────────────
// Exactly one row, by exact code. No listing, no prefix search, no count —
// a reception guest must not be able to discover that the church exists.
app.get('/guest/:code', wrap(async (req, res) => {
  const { rows } = await query('SELECT * FROM guests WHERE code = $1', [String(req.params.code).toLowerCase()])
  if (!rows[0]) return res.status(404).json({ error: 'No invitation with that code' })
  res.json(guestShape(rows[0]))
}))

// Only the RSVP columns, only on their own row. entry_point is not theirs.
app.post('/guest/:code/rsvp', wrap(async (req, res) => {
  const { answer, eventIds } = req.body || {}
  if (!['yes', 'no'].includes(answer)) return res.status(400).json({ error: 'answer must be yes or no' })
  const events = answer === 'no' ? [] : (Array.isArray(eventIds) ? eventIds : [])
  const { rows } = await query(
    `UPDATE guests SET rsvp = $2, rsvp_events = $3, rsvp_at = now()
      WHERE code = $1 RETURNING *`,
    [String(req.params.code).toLowerCase(), answer, events])
  if (!rows[0]) return res.status(404).json({ error: 'No invitation with that code' })
  res.json(guestShape(rows[0]))
}))

// ── Signing in ──────────────────────────────────────────────────────────────
app.post('/auth/login', wrap(async (req, res) => {
  const { username, password } = req.body || {}
  const session = await signIn(username, password)
  if (!session) return res.status(401).json({ error: 'Those credentials did not match' })
  res.json(session)
}))

// ── The couple ──────────────────────────────────────────────────────────────
app.get('/admin/guests', requireRole('couple'), wrap(async (_req, res) => {
  const { rows } = await query('SELECT * FROM guests ORDER BY created_at')
  res.json(rows.map(guestShape))
}))

app.post('/admin/guests', requireRole('couple'), wrap(async (req, res) => {
  const { name, email, phone, entryPoint, afterparty } = req.body || {}
  if (!name || !['church', 'reception', 'afterparty'].includes(entryPoint))
    return res.status(400).json({ error: 'name and a valid entryPoint are required' })
  const { rows } = await query(
    `INSERT INTO guests (code, name, email, phone, entry_point, afterparty)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [makeCode(), String(name).trim(), email || null, phone || null, entryPoint,
     entryPoint === 'afterparty' ? true : afterparty !== false])
  res.status(201).json(guestShape(rows[0]))
}))

app.patch('/admin/guests/:id', requireRole('couple'), wrap(async (req, res) => {
  const allowed = { name: 'name', email: 'email', phone: 'phone', entryPoint: 'entry_point', afterparty: 'afterparty' }
  const sets = [], vals = []
  for (const [k, col] of Object.entries(allowed)) {
    if (k in (req.body || {})) { vals.push(req.body[k]); sets.push(`${col} = $${vals.length + 1}`) }
  }
  if (!sets.length) return res.status(400).json({ error: 'Nothing to change' })
  const { rows } = await query(
    `UPDATE guests SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, [req.params.id, ...vals])
  if (!rows[0]) return res.status(404).json({ error: 'No such guest' })
  res.json(guestShape(rows[0]))
}))

app.delete('/admin/guests/:id', requireRole('couple'), wrap(async (req, res) => {
  await query('DELETE FROM guests WHERE id = $1', [req.params.id])
  res.status(204).end()
}))

// Both logins. Usernames only — the passwords are hashed and cannot be read
// back, which is the point of hashing them.
app.get('/admin/staff', requireRole('couple'), wrap(async (_req, res) => {
  const { rows } = await query('SELECT role, username, updated_at FROM staff ORDER BY role')
  res.json(rows.map(r => ({ role: r.role, username: r.username, updatedAt: r.updated_at })))
}))

app.post('/admin/staff/:role/password', requireRole('couple'), wrap(async (req, res) => {
  const { role } = req.params
  const { password } = req.body || {}
  if (!['couple', 'usher'].includes(role)) return res.status(400).json({ error: 'Unknown login' })
  if (!password || String(password).length < 8)
    return res.status(400).json({ error: 'Use at least 8 characters' })
  const { rowCount } = await query(
    'UPDATE staff SET password_hash = $2, updated_at = now() WHERE role = $1',
    [role, await hashPassword(String(password))])
  if (!rowCount) return res.status(404).json({ error: 'That login does not exist yet' })
  res.json({ role })
}))

// ── The door ────────────────────────────────────────────────────────────────
// Ushers may look a guest up and write check-ins. They cannot edit guests.
app.get('/door/guest/:code', requireRole('usher', 'couple'), wrap(async (req, res) => {
  const { rows } = await query('SELECT * FROM guests WHERE code = $1', [String(req.params.code).toLowerCase()])
  if (!rows[0]) return res.status(404).json({ error: 'No guest carries that code' })
  res.json(guestShape(rows[0]))
}))

app.get('/door/checkins/:door', requireRole('usher', 'couple'), wrap(async (req, res) => {
  const { rows } = await query(
    'SELECT guest_id, door, result, override, at FROM checkins WHERE door = $1 ORDER BY at', [req.params.door])
  res.json(rows.map(r => ({ guestId: r.guest_id, door: r.door, result: r.result, override: r.override, at: r.at })))
}))

app.post('/door/checkin', requireRole('usher', 'couple'), wrap(async (req, res) => {
  const { guestId, door, result, override } = req.body || {}
  if (!['church', 'reception', 'afterparty'].includes(door) || !['admitted', 'refused'].includes(result))
    return res.status(400).json({ error: 'door and result are required' })
  const { rows } = await query(
    `INSERT INTO checkins (guest_id, door, result, override, scanned_by)
     VALUES ($1, $2, $3, $4, $5) RETURNING guest_id, door, result, override, at`,
    [guestId || null, door, result, !!override, req.session.username])
  res.status(201).json(rows[0])
}))

const server = app.listen(PORT, () => console.log(`API on http://localhost:${PORT} (schema "${SCHEMA}")`))
const bye = async () => { server.close(); await pool.end(); process.exit(0) }
process.on('SIGINT', bye); process.on('SIGTERM', bye)
