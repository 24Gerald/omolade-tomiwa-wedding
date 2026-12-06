// The couple's side of the site. Every read and write goes through here.
//
// Authentication is the API's job now. The passwords that used to be hardcoded
// in this file are gone: they live hashed in Postgres, are checked server-side,
// and cannot be read back — by the couple, by me, or by anyone who opens the
// bundle. Roles are enforced there too, so the door login genuinely cannot
// reach the guest list rather than merely being hidden from it.

import { api, haveApi, token } from './api'

const SESSION = 'ot-session'

const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION)) } catch { return null } }
const writeSession = s => {
  try { s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION) } catch {}
}

/** Whoever is signed in on this device, or null. */
export async function currentUser() {
  const session = readSession()
  if (!session || !token.get()) return null
  return session
}

/** Sign in with username and password. Throws when either is wrong. */
export async function signIn(username, password) {
  const res = await api('/auth/login', { method: 'POST', body: { username, password } })
  token.set(res.token)
  const user = { username: res.username, role: res.role }
  writeSession(user)
  return user
}

export async function signOut() {
  token.set(null)
  writeSession(null)
}

/** Every guest. The API refuses this for the door login. */
export async function listGuests() {
  if (!haveApi()) return []
  return api('/admin/guests', { auth: true })
}

/** Create a guest. The code is generated server-side so it cannot be chosen. */
export async function addGuest({ name, email, phone, entryPoint, afterparty }) {
  return api('/admin/guests', { method: 'POST', auth: true, body: { name, email, phone, entryPoint, afterparty } })
}

export async function updateGuest(id, changes) {
  return api(`/admin/guests/${id}`, { method: 'PATCH', auth: true, body: changes })
}

export async function deleteGuest(id) {
  return api(`/admin/guests/${id}`, { method: 'DELETE', auth: true })
}

/**
 * The two logins.
 *
 * `password` is always null now, and the admin says so rather than offering a
 * reveal that cannot work: the passwords are hashed, so there is nothing to
 * show. Changing one is still a tap away.
 */
export async function listStaff() {
  if (!haveApi()) return []
  const rows = await api('/admin/staff', { auth: true })
  const label = { couple: 'The two of you', usher: 'Ushers at the door' }
  return rows.map(r => ({ ...r, label: label[r.role] || r.role, password: null }))
}

export async function setStaffPassword(role, password) {
  return api(`/admin/staff/${role}/password`, { method: 'POST', auth: true, body: { password } })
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
  // TODO: POST /admin/invitations once an email provider is configured.
  throw new Error('Email sending is not configured yet.')
}
