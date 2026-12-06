// Loading the one guest whose invitation this is.
//
// Concealment is a fetch rule, not a styling rule: we ask for this guest's row and
// render what their entry point opens. We never fetch the whole schedule and hide
// part of it, so an event a guest isn't invited to never reaches their browser.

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
  // Dev-only fixtures, so each tier's page can be looked at before the backend
  // exists: ?i=demo-church, ?i=demo-reception, ?i=demo-afterparty.
  // import.meta.env.DEV is false in a production build, so this cannot ship.
  if (import.meta.env.DEV && code.startsWith('demo-')) {
    // ?i=demo-church, demo-reception, demo-afterparty, or demo-church-noafter
    const rest = code.slice('demo-'.length)
    const afterparty = !rest.endsWith('-noafter')
    const entryPoint = afterparty ? rest : rest.slice(0, -'-noafter'.length)
    return { code, name: 'Ada Obi', entryPoint, afterparty, rsvp: 'pending' }
  }
  // TODO: fetch guests/<code> from Supabase. No backend is configured yet, so
  // every other code reads as unrecognised.
  return null
}

/**
 * A guest's invitation link. The single definition — nothing else builds this
 * URL by hand, so moving to a custom domain is one edit here.
 */
export function inviteUrl(code) {
  const { origin, pathname } = location
  return `${origin}${pathname}?${PARAM}=${encodeURIComponent(code)}`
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
  // TODO: update the RSVP columns on guests/<code> in Supabase. Only those
  // columns are writable by the guest; entry_point is not theirs to change.
  return { code, answer, eventIds }
}
