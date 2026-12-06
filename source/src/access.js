// Who may attend what. Every surface that needs tier logic derives it from here —
// the running order, the dress codes, the RSVP checkboxes, the pass, the door scanner.
// There is deliberately no second place where this is written.

// The day, in order. The traditional wedding is invited by word of mouth and is
// absent from the software by design; do not add it.
export const EVENTS = [
  { id: 'church', time: '1:00 PM', title: 'White wedding', note: 'The vows.' },
  { id: 'cocktail', time: '2:30 PM', title: 'Mocktails, meet and greet', note: 'Say hello, take pictures, play games, find your table.' },
  { id: 'reception', time: '3:30 PM', title: 'Reception', note: 'Food, toasts, dancing.' },
  { id: 'afterparty', time: '7:00 PM', title: 'After party', note: 'Shoes off.' }
]

// A guest's entry point. Cocktail is not one: nobody is invited specifically to it.
export const ENTRY_POINTS = ['church', 'reception', 'afterparty']

// Written out rather than sliced from EVENTS, because the cocktail breaks the
// ordering: it sits before the reception but is open to reception guests.
const OPEN = {
  church: ['church', 'cocktail', 'reception', 'afterparty'],
  reception: ['cocktail', 'reception', 'afterparty'],
  afterparty: ['afterparty']
}

/** The events a guest at this entry point may attend, in running order. */
export function eventsFor(entryPoint) {
  const open = OPEN[entryPoint]
  if (!open) return []
  return EVENTS.filter(e => open.includes(e.id))
}
