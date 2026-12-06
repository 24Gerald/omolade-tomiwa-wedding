// Who may attend what. Every surface that needs tier logic derives it from here —
// the running order, the dress codes, the RSVP checkboxes, the pass, the door scanner.
// There is deliberately no second place where this is written.

// The day, in order. The traditional wedding is invited by word of mouth and is
// absent from the software by design; do not add it.
export const EVENTS = [
  { id: 'church', time: '1:00 PM', title: 'White wedding', note: 'The vows.', dress: 'palette' },
  { id: 'cocktail', time: '2:30 PM', title: 'Mocktails, meet and greet', note: 'Say hello, take pictures, play games, find your table.', dress: 'palette' },
  { id: 'reception', time: '3:30 PM', title: 'Reception', note: 'Food, toasts, dancing.', dress: 'palette' },
  { id: 'afterparty', time: '7:00 PM', title: 'After party', note: 'Shoes off.', dress: 'free' }
]

// PLACEHOLDER SWATCHES. The couple's colour board has not been supplied yet;
// these are the site's own palette standing in. Swap the hex values and names
// when the image arrives — nothing else needs to change.
export const PALETTE = [
  { name: 'Wine', hex: '#4a141c' },
  { name: 'Burgundy', hex: '#6b1e28' },
  { name: 'Champagne', hex: '#c9a46a' },
  { name: 'Gold', hex: '#e2bf7e' },
  { name: 'Ivory', hex: '#f3efe7' },
  { name: 'Espresso', hex: '#16110e' }
]

const DRESS = {
  palette: {
    id: 'palette',
    title: 'The colour theme',
    note: 'Any English or dinner dress, in one of these colours. If something in your wardrobe already matches, wear it — nothing needs to be bought as a set.',
    swatches: PALETTE
  },
  free: {
    id: 'free',
    title: 'Wear anything you like',
    note: 'Whatever you dance best in.'
  }
}

// A guest's entry point. Cocktail is not one: nobody is invited specifically to it.
export const ENTRY_POINTS = ['church', 'reception', 'afterparty']

// Written out rather than sliced from EVENTS, because the cocktail breaks the
// ordering: it sits before the reception but is open to reception guests.
const OPEN = {
  church: ['church', 'cocktail', 'reception', 'afterparty'],
  reception: ['cocktail', 'reception', 'afterparty'],
  afterparty: ['afterparty']
}

/**
 * The events this guest may attend, in running order.
 *
 * Two things decide it. The entry point says where their day starts, and
 * everything from there runs on — a church guest always has the reception.
 * The after party is separate: it can be cut off the end on its own, because
 * some guests are at the church and the reception but not invited onward.
 *
 * `afterparty` defaults to included; only an explicit false removes it. For a
 * guest whose entry point *is* the after party the flag is meaningless, so it
 * is ignored rather than allowed to produce a guest invited to nothing.
 */
export function eventsFor(guest) {
  const open = OPEN[guest?.entryPoint]
  if (!open) return []
  const includeAfter = guest.entryPoint === 'afterparty' || guest.afterparty !== false
  return EVENTS.filter(e => open.includes(e.id) && (e.id !== 'afterparty' || includeAfter))
}

/**
 * What this guest should wear, grouped by dress code rather than by event.
 * Guests don't change between the church, the cocktail and the reception, so
 * repeating the same swatches on three cards would be noise. Each entry carries
 * the events it covers, so the guest can see which part of the day it applies to.
 */
export function dressFor(guest) {
  const out = []
  for (const event of eventsFor(guest)) {
    const existing = out.find(d => d.id === event.dress)
    if (existing) existing.events.push(event.title)
    else out.push({ ...DRESS[event.dress], events: [event.title] })
  }
  return out
}
