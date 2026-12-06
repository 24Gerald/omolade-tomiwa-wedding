// The couple's side of the site. Everything the admin area reads or writes goes
// through here, so the screens can be built and used before a backend exists —
// when Supabase lands, only this file changes.
//
// Everything below the DEV guard is a fixture: it lets the couple click through
// the whole admin with sample data. import.meta.env.DEV is false in a production
// build, so none of it ships.

const DEV = import.meta.env.DEV
const KEY = 'ot-admin-dev'

// ───────────────────────────────────────────────────────────────────────────
// TEMPORARY LOCAL LOGINS — remove when Supabase auth is wired up.
//
// These are hardcoded at the couple's request so the deployed site is usable
// before a backend exists. This repository is public and the bundle ships to
// every visitor, so treat both as published, not secret. They currently guard
// an admin that holds no data: listGuests() returns [] without a backend.
// The moment real guests are stored, authentication has to move server-side.
// ───────────────────────────────────────────────────────────────────────────
export const USING_LOCAL_LOGINS = true

const LOCAL_LOGINS = {
  couple: { username: 'tomiwaomolade', password: 'tomiwa@omolade', label: 'The two of you' },
  usher: { username: 'qr_omolade_tomiwa', password: 'qromoladetomiwa', label: 'Ushers at the door' }
}

export const STAFF = Object.entries(LOCAL_LOGINS).map(([role, v]) => ({ role, username: v.username, label: v.label }))

// A password changed from the admin is kept on that device only — there is
// nowhere else to put it until Supabase exists. Say so in the interface.
const PW_KEY = 'ot-staff-pw'
const overrides = () => { try { return JSON.parse(localStorage.getItem(PW_KEY)) || {} } catch { return {} } }

export function passwordFor(role) {
  return overrides()[role] ?? LOCAL_LOGINS[role]?.password ?? null
}

const SESSION = 'ot-session'

const SEED = [
  { id: '1', code: 'ada7f3k', name: 'Ada Obi', email: 'ada@example.com', phone: null, entryPoint: 'church', afterparty: true, rsvp: 'yes', rsvpEvents: ['church', 'cocktail', 'reception', 'afterparty'], inviteSentAt: '2027-01-04T10:00:00Z' },
  { id: '2', code: 'bem2k9x', name: 'Bem Tarka', email: null, phone: '+2348012345678', entryPoint: 'afterparty', afterparty: true, rsvp: 'pending', rsvpEvents: [], inviteSentAt: null },
  { id: '3', code: 'chi5m2p', name: 'Chidi Eze', email: 'chidi@example.com', phone: null, entryPoint: 'reception', afterparty: true, rsvp: 'yes', rsvpEvents: ['reception', 'afterparty'], inviteSentAt: '2027-01-04T10:00:00Z' },
  // Aunt Dami is at the church and the reception, and goes home after it.
  { id: '4', code: 'dami8q4', name: 'Dami Adeyemi', email: 'dami@example.com', phone: null, entryPoint: 'church', afterparty: false, rsvp: 'yes', rsvpEvents: ['church', 'reception'], inviteSentAt: '2027-01-04T10:00:00Z' },
  { id: '5', code: 'efe3w7n', name: 'Efe Okoro', email: 'efe@example.com', phone: null, entryPoint: 'reception', afterparty: false, rsvp: 'no', rsvpEvents: [], inviteSentAt: null },
  { id: '6', code: 'fun9d2s', name: 'Funke Bello', email: 'funke@example.com', phone: null, entryPoint: 'reception', afterparty: true, rsvp: 'pending', rsvpEvents: [], inviteSentAt: null }
]

function devRead() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || { guests: SEED } }
  catch { return { guests: SEED } }
}
function devWrite(state) {
  try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch {}
  return state
}

/** Whoever is signed in on this device, or null. */
export async function currentUser() {
  try { return JSON.parse(localStorage.getItem(SESSION)) } catch { return null }
}

/** Sign in with username and password. Throws when either is wrong. */
export async function signIn(username, password) {
  const given = String(username || '').trim().toLowerCase()
  const role = Object.keys(LOCAL_LOGINS).find(r => LOCAL_LOGINS[r].username === given)
  if (!role || password !== passwordFor(role)) throw new Error('Those credentials did not match')
  const user = { username: LOCAL_LOGINS[role].username, role }
  try { localStorage.setItem(SESSION, JSON.stringify(user)) } catch {}
  return user
}

export async function signOut() {
  try { localStorage.removeItem(SESSION) } catch {}
}

/** Both logins, with their current passwords, for the admin panel. */
export async function listStaff() {
  return STAFF.map(s => ({ ...s, password: passwordFor(s.role) }))
}

/** Change a password. Local to this device until there is a backend. */
export async function setStaffPassword(role, password) {
  try { localStorage.setItem(PW_KEY, JSON.stringify({ ...overrides(), [role]: password })) } catch {}
}

/** Every guest. Readable only by the couple; guests can fetch their own row only. */
export async function listGuests() {
  if (DEV) return devRead().guests
  // TODO: select * from guests, behind the couple's RLS policy.
  return []
}

/** Create a guest. The code is generated server-side so it cannot be chosen. */
export async function addGuest({ name, email, phone, entryPoint }) {
  if (DEV) {
    const state = devRead()
    const id = String(state.guests.length + 1)
    const code = name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 3) + id + 'x9k'
    const guest = { id, code, name, email, phone, entryPoint, rsvp: 'pending', rsvpEvents: [], inviteSentAt: null }
    devWrite({ ...state, guests: [...state.guests, guest] })
    return guest
  }
  // TODO: insert into guests, returning the generated code.
  throw new Error('No backend configured yet.')
}

export async function updateGuest(id, changes) {
  if (DEV) {
    const state = devRead()
    devWrite({ ...state, guests: state.guests.map(g => g.id === id ? { ...g, ...changes } : g) })
    return
  }
  // TODO: update guests set ... where id = ...
  throw new Error('No backend configured yet.')
}

export async function deleteGuest(id) {
  if (DEV) {
    const state = devRead()
    devWrite({ ...state, guests: state.guests.filter(g => g.id !== id) })
    return
  }
  // TODO: delete from guests where id = ...
  throw new Error('No backend configured yet.')
}

/**
 * Email an invitation to each of these guest ids, and stamp invite_sent_at.
 *
 * Must be queued and resumable rather than fire-and-forget: free email tiers cap
 * daily volume (Resend ~100/day, Brevo ~300/day), and a few hundred guests in one
 * press will hit that. Returns per-guest outcomes so a partial failure is visible
 * instead of silently dropping someone.
 */
export async function sendInvitations(guestIds) {
  if (DEV) {
    const state = devRead()
    const at = '2027-01-10T09:00:00Z'
    devWrite({ ...state, guests: state.guests.map(g => guestIds.includes(g.id) ? { ...g, inviteSentAt: at } : g) })
    return guestIds.map(id => ({ id, status: 'sent' }))
  }
  // TODO: hand to a queued send; return [{ id, status: 'sent' | 'failed', error }].
  throw new Error('No backend configured yet.')
}
