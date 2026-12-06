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
  // TODO: fetch guests/<code> from Supabase. No backend is configured yet, so
  // every code currently reads as unrecognised.
  return null
}
