// The door. An usher stands at one of these and scans passes against it.
//
// The verdict is decided here, not by the person holding the phone. An usher
// reading "entry point: reception" off a screen at the church gate is being
// asked to do tier arithmetic at the one moment there is a queue behind them.

import { EVENTS, eventsFor } from './access'

/** The cocktail is not a door: nobody is invited to it, so nobody is turned away from it. */
export const DOORS = ['church', 'reception', 'afterparty']

/** Short name for the door picker. */
export const doorName = id => ({ church: 'Church', reception: 'Reception', afterparty: 'After party' }[id] || id)

/** How the door reads in a sentence: "not invited to the church". */
export const doorPhrase = id => ({ church: 'the church', reception: 'the reception', afterparty: 'the after party' }[id] || id)

/**
 * What this scan means at this door.
 *
 *   admitted  — invited here and not yet through this door
 *   refused   — invited to the wedding, but not to this part of it
 *   repeat    — already came through this door; strict, but overridable
 *   unknown   — no guest carries this code
 *
 * `repeat` is red rather than a quiet wave-through. One invite admits one
 * person, and a forwarded WhatsApp link is the likeliest way that breaks, so a
 * second scan should cost somebody a decision. The usher can still override
 * when they can see it is the same guest coming back in.
 */
export function verdictFor({ guest, door, prior = [] }) {
  if (!guest) return { state: 'unknown' }
  if (!eventsFor(guest).some(e => e.id === door)) return { state: 'refused', guest }
  const already = prior.find(c => c.guestId === guest.id && c.result === 'admitted')
  if (already) return { state: 'repeat', guest, at: already.at }
  return { state: 'admitted', guest }
}

export const EVENT_TITLE = id => EVENTS.find(e => e.id === id)?.title || id

import { api, haveApi } from './api'

/** The one guest carrying this code, or null. */
export async function findGuestByCode(code) {
  if (!haveApi()) return null
  try { return await api(`/door/guest/${encodeURIComponent(code)}`, { auth: true }) }
  catch { return null }
}

/** Scans already made at this door, so repeats can be caught. */
export async function checkinsAtDoor(door) {
  if (!haveApi()) return []
  try { return await api(`/door/checkins/${encodeURIComponent(door)}`, { auth: true }) }
  catch { return [] }
}

/** Every scan is recorded, including refusals and overrides. */
export async function recordCheckin({ guestId, door, result, override = false }) {
  if (!haveApi()) return { guestId, door, result, override, at: new Date().toISOString() }
  return api('/door/checkin', { method: 'POST', auth: true, body: { guestId, door, result, override } })
}
