// The couple's side of the site. Everything the admin area reads or writes goes
// through here, so the screens can be built and used before a backend exists —
// when Supabase lands, only this file changes.
//
// Everything below the DEV guard is a fixture: it lets the couple click through
// the whole admin with sample data. import.meta.env.DEV is false in a production
// build, so none of it ships.

const DEV = import.meta.env.DEV
const KEY = 'ot-admin-dev'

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
  try { return JSON.parse(sessionStorage.getItem(KEY)) || { user: null, guests: SEED } }
  catch { return { user: null, guests: SEED } }
}
function devWrite(state) {
  try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch {}
  return state
}

/** The signed-in couple member, or null. */
export async function currentUser() {
  if (DEV) return devRead().user
  // TODO: Supabase auth session.
  return null
}

/** Sign in with email and password. Throws on bad credentials. */
export async function signIn(email, password) {
  if (DEV) {
    const user = { email }
    devWrite({ ...devRead(), user })
    return user
  }
  // TODO: Supabase signInWithPassword.
  throw new Error('No backend configured yet.')
}

export async function signOut() {
  if (DEV) return void devWrite({ ...devRead(), user: null })
  // TODO: Supabase signOut.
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
