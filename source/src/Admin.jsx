import { useEffect, useMemo, useState } from 'react'
import { currentUser, signIn, signOut, listGuests, addGuest, sendInvitations, listStaff, setStaffPassword, USING_LOCAL_LOGINS } from './admin-data'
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
  const [username, setUsername] = useState(''); const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try { onDone(await signIn(username, password)) }
    catch { setErr('That username and password did not match.') }
    setBusy(false)
  }
  return (
    <div className="admin-gate">
      <form className="gate-card" onSubmit={submit}>
        <p className="admin-mark">{COUPLE.monogram}</p>
        <h1 className="gate-title">The guest list</h1>
        <label className="field">Username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck="false" required /></label>
        <label className="field">Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p className="note err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>)
}

// The couple hand the door login to ushers on the day, so they need to be able
// to look it up. Their own password is not shown: they already know it, and
// keeping it readable would buy nothing.
function StaffRow({ staff, onChanged }) {
  const [shown, setShown] = useState(false)
  const [editing, setEditing] = useState(false)
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  async function save(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await setStaffPassword(staff.role, next); setNext(''); setEditing(false); onChanged() }
    catch { setErr("That didn't save.") }
    setBusy(false)
  }
  return (
    <li className="staff">
      <div>
        <p className="staff-label">{staff.label}</p>
        <p className="staff-user">{staff.username}</p>
      </div>
      <p className="staff-pass">
        {staff.password == null
          ? <span className="dim">Only they know it</span>
          : shown ? <span className="mono">{staff.password}</span> : <span className="dim">••••••••</span>}
      </p>
      <div className="staff-actions">
        {staff.password != null &&
          <button className="btn line dark small" onClick={() => setShown(v => !v)}>{shown ? 'Hide' : 'Show'}</button>}
        <button className="btn line dark small" onClick={() => setEditing(v => !v)}>Change password</button>
      </div>
      {editing &&
        <form className="staff-edit" onSubmit={save}>
          <label className="field">New password
            <input type="text" value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" required />
          </label>
          <button className="btn" disabled={busy || !next}>{busy ? 'Saving…' : 'Save'}</button>
          {err && <p className="note err">{err}</p>}
        </form>}
    </li>)
}

function StaffAccess() {
  const [staff, setStaff] = useState([])
  const [reload, setReload] = useState(0)
  useEffect(() => { listStaff().then(setStaff, () => setStaff([])) }, [reload])
  return (
    <section className="admin-staff" aria-label="Who can sign in">
      <h2 className="sec-title">Who can sign in</h2>
      {USING_LOCAL_LOGINS &&
        <p className="note">These two logins are built into the site itself, so anyone who
        looks at its code can read them. They are a stopgap until the guest list moves to a
        database. A password changed here is remembered on this device only.</p>}
      <ul className="staff-list">
        {staff.map(s => <StaffRow key={s.role} staff={s} onChanged={() => setReload(n => n + 1)} />)}
      </ul>
    </section>)
}

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Counts from zero to the figure once, on arrival. One orchestrated moment
 * rather than motion scattered over the page — and the bar is driven from the
 * same value, so the number and its fill move together.
 */
function useCountUp(target, delay = 0) {
  const [n, setN] = useState(reduced ? target : 0)
  useEffect(() => {
    if (reduced) { setN(target); return }
    let raf
    const start = performance.now() + delay
    const tick = now => {
      const k = Math.max(0, Math.min(1, (now - start) / 900))
      setN(Math.round((1 - Math.pow(1 - k, 3)) * target))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // Backstop. Browsers stop firing rAF in a background tab, which would leave
    // the count frozen at zero — a wrong number is worse than no animation.
    // Timers are only throttled, not stopped, so this always settles the truth.
    const settle = setTimeout(() => setN(target), delay + 1100)
    return () => { cancelAnimationFrame(raf); clearTimeout(settle) }
  }, [target, delay])
  return n
}

// Confirmed against invited, as a filling bar. Borrowed wholesale from the gift
// room on the guest side — wine ground, gold fill — so the couple's two halves
// of the site speak the same way.
function Plate({ title, n, invited, index }) {
  const shown = useCountUp(n, index * 110)
  const pct = invited ? Math.min(100, (shown / invited) * 100) : 0
  return (
    <li className="plate" aria-label={title}>
      <p className="plate-name">{title}</p>
      <p className="plate-n"><b>{shown}</b><i>of {invited} invited</i></p>
      <div className="bar"><i style={{ width: pct + '%' }} /></div>
    </li>)
}

function Headcount({ guests }) {
  const coming = guests.filter(g => g.rsvp === 'yes')
  const perEvent = EVENTS.map(ev => ({
    ...ev,
    n: coming.filter(g => (g.rsvpEvents || []).includes(ev.id)).length,
    invited: guests.filter(g => eventsFor(g).some(e => e.id === ev.id)).length
  }))
  const totals = [
    { id: 'invited', label: 'Invited', n: guests.length },
    { id: 'coming', label: 'Coming', n: coming.length },
    { id: 'declined', label: 'Declined', n: guests.filter(g => g.rsvp === 'no').length },
    { id: 'pending', label: 'No reply', n: guests.filter(g => !g.rsvp || g.rsvp === 'pending').length }
  ]
  const replied = guests.length - totals[3].n
  return (
    <section className="heads" aria-label="Headcount">
      <div className="heads-head">
        <h2 className="heads-title">Plates to lay</h2>
        <p className="heads-sub">{replied} of {guests.length} have replied</p>
      </div>
      <ul className="plates">
        {perEvent.map((e, i) => <Plate key={e.id} title={e.title} n={e.n} invited={e.invited} index={i} />)}
      </ul>
      <ul className="totals">
        {totals.map(t => <li key={t.id} aria-label={t.label}><b>{t.n}</b> {t.label}</li>)}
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
    <li className={'guest is-' + (guest.rsvp || 'pending')}>
      <div className="g-who">
        <p className="g-name">{guest.name}</p>
        <p className="g-span">{spanLabel(guest)}</p>
      </div>
      <p className="g-reply">{REPLY[guest.rsvp] || 'No reply'}</p>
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
  // The door login can scan; it cannot read or change the guest list.
  if (user.role !== 'couple') return (
    <div className="admin-gate">
      <div className="gate-card">
        <p className="admin-mark">{COUPLE.monogram}</p>
        <h1 className="gate-title">Not this login</h1>
        <p>You are signed in with the door login, which only opens the scanner.</p>
        <div className="row">
          <a className="btn" href="#scan">Go to the scanner</a>
          <button className="btn line dark" onClick={() => signOut().then(() => setUser(null))}>Sign out</button>
        </div>
      </div>
    </div>)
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
      <StaffAccess />
      {sending && <SendDialog guests={guests} onClose={() => setSending(false)} onSent={refresh} />}
    </div>)
}
