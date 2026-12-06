// Server-only database access. Imported by route handlers and by the guest
// page's server render — never by anything that reaches the browser.
import { query } from './db.js'

export const guestShape = r => r && ({
  id: r.id, code: r.code, name: r.name, email: r.email, phone: r.phone,
  entryPoint: r.entry_point, afterparty: r.afterparty,
  rsvp: r.rsvp, rsvpEvents: r.rsvp_events, rsvpAt: r.rsvp_at?.toISOString?.() ?? r.rsvp_at,
  inviteSentAt: r.invite_sent_at?.toISOString?.() ?? r.invite_sent_at
})

// Codes avoid look-alike characters so they survive being read aloud.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
export const makeCode = (n = 7) =>
  Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

/** Exactly one guest, by exact code. Never a list, never a prefix match. */
export async function findGuestByCode(code) {
  if (!code) return null
  try {
    const { rows } = await query('SELECT * FROM guests WHERE code = $1', [String(code).toLowerCase()])
    return guestShape(rows[0]) || null
  } catch {
    return null
  }
}

export async function listGuests() {
  const { rows } = await query('SELECT * FROM guests ORDER BY created_at')
  return rows.map(guestShape)
}
