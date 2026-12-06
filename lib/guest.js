// Loading the one guest whose invitation this is.
//
// Concealment is a fetch rule, not a styling rule: we ask for this guest's row and
// render what their entry point opens. We never fetch the whole schedule and hide
// part of it, so an event a guest isn't invited to never reaches their browser.

import { api, haveApi } from './api'

const PARAM = 'i'

/** The invite code in the current URL, or null. */
export function codeFromUrl(search = location.search) {
  const code = new URLSearchParams(search).get(PARAM)
  return code && code.trim() ? code.trim() : null
}

/**
 * The guest this invitation belongs to, or null when there is no usable code.
 * A missing code and an unrecognised code both return null — the page must not
 * let anyone tell a near-miss from a miss.
 */
export async function loadGuest() {
  const code = codeFromUrl()
  if (!code) return null

  // Dev fixtures for looking at each tier without touching the database:
  // ?i=demo-church, demo-reception, demo-afterparty, demo-church-noafter.
  // import.meta.env.DEV is false in a production build, so these cannot ship.
  if (import.meta.env.DEV && code.startsWith('demo-')) {
    const rest = code.slice('demo-'.length)
    const afterparty = !rest.endsWith('-noafter')
    const entryPoint = afterparty ? rest : rest.slice(0, -'-noafter'.length)
    return { code, name: 'Ada Obi', entryPoint, afterparty, rsvp: 'pending' }
  }

  if (!haveApi()) return null
  try {
    return await api(`/guest/${encodeURIComponent(code)}`)
  } catch {
    // An unknown code and an unreachable server look the same from here, on
    // purpose: nobody should be able to tell a near-miss from a miss.
    return null
  }
}

/**
 * A guest's invitation link. The single definition — nothing else builds this
 * URL by hand, so moving to a custom domain is one edit here.
 */
export function inviteUrl(code) {
  const origin = typeof location === 'undefined' ? '' : location.origin
  return `${origin}/i/${encodeURIComponent(code)}`
}

/**
 * The answer an email or WhatsApp button is suggesting: 'yes', 'no', or null.
 *
 * It only pre-selects. Nothing is ever saved from a URL alone — spam filters and
 * link previewers fetch URLs unattended, and would otherwise RSVP on the guest's
 * behalf. The guest still presses a button.
 */
export function rsvpIntent(search = location.search) {
  const want = new URLSearchParams(search).get('rsvp')
  return want === 'yes' || want === 'no' ? want : null
}

/**
 * Record which of their open events a guest will attend.
 * `answer` is 'yes' or 'no'; `eventIds` is empty when they decline.
 * Editable indefinitely — a guest may change their mind, and the couple would
 * rather read it here than in a WhatsApp message.
 */
export async function saveRsvp(code, answer, eventIds) {
  if (!haveApi()) return { code, answer, eventIds }
  // The API updates only the RSVP columns; entry_point is not the guest's to change.
  return api(`/guest/${encodeURIComponent(code)}/rsvp`, { method: 'POST', body: { answer, eventIds } })
}
