import { useEffect, useMemo, useState } from 'react'
import { currentUser, signIn, signOut, listGuests, addGuest, sendInvitations } from './admin-data'
import { COUPLE } from './config'
import { EVENTS, ENTRY_POINTS, eventsFor } from './access'
import { inviteUrl } from './guest'

const TIER_LABEL = { church: 'The church', reception: 'The reception', afterparty: 'After party only' }

/**
 * How far through the day this guest is invited, as a phrase.
 *
 * Reads from their entry point, not the first event that happens to be open:
 * the cocktail opens for reception guests but nobody is invited *to* it, so
 * "Reception through After party" is the truth and "Mocktails, meet and greet
 * through After party" is noise.
 */
function spanLabel(guest) {
  const open = eventsFor(guest)
  if (!open.length) return 'Not invited'
  const entry = EVENTS.find(e => e.id === guest.entryPoint) || open[0]
  const last = open[open.length - 1]
  return entry.id === last.id ? `${entry.title} only` : `${entry.title} through ${last.title}`
}

function SignIn({ onDone }) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try { onDone(await signIn(email.trim().toLowerCase(), password)) }
    catch { setErr('That email and password did not match.') }
    setBusy(false)
  }
  return (
    <div className="admin-gate">
      <form className="gate-card" onSubmit={submit}>
        <p className="admin-mark">{COUPLE.monogram}</p>
        <h1 className="gate-title">The guest list</h1>
        <label className="field">Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label>
        <label className="field">Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p className="note err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>)
}

// The headcount is why this page exists, so it gets the one bold gesture:
// the oversized display numerals the countdown already uses on the guest side.
// Counted from what guests ticked, never from who was invited.
function Headcount({ guests }) {
  const coming = guests.filter(g => g.rsvp === 'yes')
  const perEvent = EVENTS.map(ev => ({ ...ev, n: coming.filter(g => (g.rsvpEvents || []).includes(ev.id)).length }))
  const totals = [
    { id: 'invited', label: 'Invited', n: guests.length },
    { id: 'coming', label: 'Coming', n: coming.length },
    { id: 'declined', label: 'Declined', n: guests.filter(g => g.rsvp === 'no').length },
    { id: 'pending', label: 'No reply', n: guests.filter(g => !g.rsvp || g.rsvp === 'pending').length }
  ]
  return (
    <section className="heads" aria-label="Headcount">
      <h2 className="sec-title">Plates to lay</h2>
      <ul className="tally">
        {perEvent.map(e => <li key={e.id} aria-label={e.title}><b>{e.n}</b><span>{e.title}</span></li>)}
      </ul>
      <ul className="tally small">
        {totals.map(t => <li key={t.id} aria-label={t.label}><b>{t.n}</b><span>{t.label}</span></li>)}
      </ul>
    </section>)
}

function AddGuest({ onAdded, onCancel }) {
  const [name, setName] = useState(''); const [email, setEmail] = useState('')
  const [phone, setPhone] = useState(''); const [entryPoint, setEntryPoint] = useState('reception')
  const [afterparty, setAfterparty] = useState(true)
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  // Someone whose day *starts* at the after party is necessarily invited to it.
  const lateOnly = entryPoint === 'afterparty'

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      await addGuest({
        name: name.trim(),
        email: email.trim().toLowerCase() || null,
        phone: phone.trim() || null,
        entryPoint,
        afterparty: lateOnly ? true : afterparty
      })
      setName(''); setEmail(''); setPhone(''); onAdded()
    } catch { setErr("That didn't save. Check your connection and try again.") }
    setBusy(false)
  }

  return (
    <form className="add-card" onSubmit={submit}>
      <label className="field">Full name<input value={name} onChange={e => setName(e.target.value)} required autoFocus /></label>
      <label className="field">Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Optional" /></label>
      <label className="field">Phone<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="For WhatsApp" /></label>
      <label className="field">Invited from
        <select value={entryPoint} onChange={e => setEntryPoint(e.target.value)}>
          {ENTRY_POINTS.map(t => <option key={t} value={t}>{TIER_LABEL[t]}</option>)}
        </select>
      </label>
      <label className="field check">
        <input type="checkbox" checked={lateOnly ? true : afterparty} disabled={lateOnly}
          onChange={e => setAfterparty(e.target.checked)} />
        After party
      </label>
      <div className="add-actions">
        <button type="button" className="btn line dark" onClick={onCancel}>Cancel</button>
        <button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add guest'}</button>
      </div>
      {err && <p className="note err">{err}</p>}
    </form>)
}

// WhatsApp carries most Lagos wedding invitations, so it sits beside email
// rather than behind it.
function whatsappMessage(guest) {
  return `Hi ${guest.name.split(' ')[0]}, you're invited to ${COUPLE.bride} and ${COUPLE.groom}'s wedding. `
    + `The running order, what to wear and your entry pass are all here: ${inviteUrl(guest.code)}`
}

const REPLY = { yes: 'Coming', no: 'Declined' }

function GuestRow({ guest, copied, onCopy }) {
  return (
    <li className="guest">
      <div className="g-who">
        <p className="g-name">{guest.name}</p>
        <p className="g-span">{spanLabel(guest)}</p>
      </div>
      <p className={'g-reply is-' + (guest.rsvp || 'pending')}>{REPLY[guest.rsvp] || 'No reply'}</p>
      <p className="g-contact">{guest.email || guest.phone || <span className="dim">No contact yet</span>}</p>
      <div className="g-actions">
        <button className="btn line dark small" onClick={() => onCopy('l' + guest.id, inviteUrl(guest.code))}>
          {copied === 'l' + guest.id ? 'Copied' : 'Copy link'}
        </button>
        <button className="btn line dark small" onClick={() => onCopy('w' + guest.id, whatsappMessage(guest))}>
          {copied === 'w' + guest.id ? 'Copied' : 'WhatsApp'}
        </button>
        {guest.inviteSentAt && <span className="g-sent">Sent</span>}
      </div>
    </li>)
}

function Guests({ guests, onChanged }) {
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [copied, setCopied] = useState('')

  const copy = async (key, text) => {
    await navigator.clipboard.writeText(text)
    setCopied(key); setTimeout(() => setCopied(''), 1600)
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return guests
    return guests.filter(g => [g.name, g.email, g.phone, TIER_LABEL[g.entryPoint], spanLabel(g)]
      .some(v => v && v.toLowerCase().includes(q)))
  }, [guests, query])

  return (
    <section className="guest-list" aria-label="Guests">
      <div className="list-head">
        <h2 className="sec-title">{guests.length} guests</h2>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Search by name, email or tier" aria-label="Search guests" />
        {!adding && <button className="btn" onClick={() => setAdding(true)}>New guest</button>}
      </div>

      {adding && <AddGuest onAdded={() => { setAdding(false); onChanged() }} onCancel={() => setAdding(false)} />}

      {shown.length === 0
        ? <p className="empty">{guests.length === 0
            ? 'No guests yet. Add the first one and their invitation link appears here.'
            : `No guest matches “${query}”.`}</p>
        : <ul className="guests">
            {shown.map(g => <GuestRow key={g.id} guest={g} copied={copied} onCopy={copy} />)}
          </ul>}
    </section>)
}

// Nothing is sent until the couple have read the count. A stray tap on
// "Send invitations" must never put mail in hundreds of inboxes.
function SendDialog({ guests, onClose, onSent }) {
  const [who, setWho] = useState('all')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const [result, setResult] = useState(null)

  const inTier = guests.filter(g => who === 'all' || g.entryPoint === who)
  const notYetSent = inTier.filter(g => !g.inviteSentAt)
  const emailable = notYetSent.filter(g => g.email)
  const whatsappOnly = notYetSent.filter(g => !g.email)

  async function send() {
    setErr(''); setBusy(true)
    try { setResult(await sendInvitations(emailable.map(g => g.id))); onSent() }
    catch { setErr("The send didn't start. Check your connection and try again.") }
    setBusy(false)
  }

  return (
    <div className="modal" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Send invitations">
        <h2 className="sheet-title">Send invitations</h2>
        <label className="field">Who
          <select value={who} onChange={e => setWho(e.target.value)}>
            <option value="all">Everyone not yet invited</option>
            {ENTRY_POINTS.map(t => <option key={t} value={t}>{TIER_LABEL[t]}</option>)}
          </select>
        </label>

        <p className="count-line">{emailable.length} guests will be emailed.</p>
        {whatsappOnly.length > 0 &&
          <p className="note">{whatsappOnly.length} has no email address. Copy {whatsappOnly.length === 1 ? 'their' : 'the'} WhatsApp message from the list instead.</p>}
        {inTier.length !== notYetSent.length &&
          <p className="dim">{inTier.length - notYetSent.length} already invited, and will be skipped.</p>}

        {err && <p className="note err">{err}</p>}
        {result && <p className="note">Sent {result.filter(r => r.status === 'sent').length} of {result.length}.</p>}

        <div className="row">
          <button className="btn line dark" onClick={onClose}>Close</button>
          <button className="btn" disabled={busy || emailable.length === 0} onClick={send}>
            {busy ? 'Sending…' : 'Send now'}
          </button>
        </div>
      </div>
    </div>)
}

export default function Admin() {
  const [user, setUser] = useState(undefined)
  const [guests, setGuests] = useState([])
  const [reload, setReload] = useState(0)
  const [sending, setSending] = useState(false)
  useEffect(() => { currentUser().then(setUser, () => setUser(null)) }, [])
  useEffect(() => { if (user) listGuests().then(setGuests, () => setGuests([])) }, [user, reload])
  const refresh = () => setReload(n => n + 1)

  if (user === undefined) return null
  if (!user) return <SignIn onDone={setUser} />
  return (
    <div className="admin">
      <header className="admin-top">
        <span className="admin-mark">{COUPLE.monogram}</span>
        <div className="row">
          <button className="btn small" onClick={() => setSending(true)}>Send invitations</button>
          <a className="btn line dark small" href="#">Back to the site</a>
          <button className="btn line dark small" onClick={() => signOut().then(() => setUser(null))}>Sign out</button>
        </div>
      </header>
      <Headcount guests={guests} />
      <Guests guests={guests} onChanged={refresh} />
      {sending && <SendDialog guests={guests} onClose={() => setSending(false)} onSent={refresh} />}
    </div>)
}
