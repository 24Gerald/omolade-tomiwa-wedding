// The gift list's data layer.
//
// Replaces the old Claude-artifact database module, which could never work
// outside that runtime. Giving is still simulated: the couple have chosen real
// Paystack payments, and until that is wired a contribution must not be
// recorded as money received. See the spec's §Payments.

import { api, haveApi } from './api'

/** Totals given per gift, so the progress bars mean something. */
export function watch(_collection, cb) {
  let cancelled = false
  if (haveApi()) {
    api('/gifts/contributions')
      .then(rows => { if (!cancelled) cb(rows) })
      .catch(() => { if (!cancelled) cb([]) })
  } else {
    cb([])
  }
  return () => { cancelled = true }
}

/**
 * Record a gift. Deliberately refuses rather than pretending.
 *
 * Until Paystack verification exists server-side, there is no honest way to
 * mark a gift as given: the browser cannot be trusted to say money arrived.
 * Throwing means the modal shows its error state rather than a thank-you for
 * a payment that never happened.
 */
export async function give(_giftId, _amount, _name, _message) {
  throw new Error('Gifts are not open yet.')
}

/** The old per-device pass. Nothing stores one any more. */
export const myPass = () => null
