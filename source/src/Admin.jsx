import { useEffect, useState } from 'react'
import { currentUser, signIn, signOut, listGuests, addGuest, sendInvitations } from './admin-data'
import { COUPLE } from './config'
import { EVENTS, ENTRY_POINTS, eventsFor } from './access'
import { inviteUrl } from './guest'

const TIER_LABEL = { church: 'From the church', reception: 'From the reception', afterparty: 'After party only' }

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
      <form className="form" onSubmit={submit}>
        <span className="eyebrow">{COUPLE.monogram} &middot; Admin</span>
        <h1 className="h3">Sign in</h1>
        <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label>
        <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p className="note err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>)
}

// The number the whole project exists for. Counted from what guests actually
// ticked, not from who was invited — the gap between those two is the point.
function Headcount({ guests }) {
  const coming = guests.filter(g => g.rsvp === 'yes')
  const perEvent = EVENTS.map(ev => ({
    ...ev,
    n: coming.filter(g => (g.rsvpEvents || []).includes(ev.id)).length
  }))
  const totals = [
    { id: 'invited', label: 'Invited', n: guests.length },
    { id: 'coming', label: 'Coming', n: coming.length },
    { id: 'declined', label: 'Declined', n: guests.filter(g => g.rsvp === 'no').length },
    { id: 'pending', label: 'No reply yet', n: guests.filter(g => !g.rsvp || g.rsvp === 'pending').length }
  ]
  return (
    <section className="admin-sec" aria-label="Headcount">
      <h2 className="h3">Headcount</h2>
      <ul className="tally">
        {perEvent.map(e => (
          <li key={e.id} aria-label={e.title}><b>{e.n}</b><span>{e.title}</span></li>
        ))}
      </ul>
      <ul className="tally muted-tally">
        {totals.map(t => (
          <li key={t.id} aria-label={t.label}><b>{t.n}</b><span>{t.label}</span></li>
        ))}
      </ul>
    </section>)
}

function AddGuest({ onAdded }) {
  const [name, setName] = useState(''); const [email, setEmail] = useState('')
  const [phone, setPhone] = useState(''); const [entryPoint, setEntryPoint] = useState('reception')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      await addGuest({ name: name.trim(), email: email.trim().toLowerCase() || null, phone: phone.trim() || null, entryPoint })
      setName(''); setEmail(''); setPhone(''); onAdded()
    } catch { setErr("That didn't save. Check your connection and try again.") }
    setBusy(false)
  }
  return (
    <form className="add-guest" onSubmit={submit}>
      <label>Full name<input value={name} onChange={e => setName(e.target.value)} required /></label>
      <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Optional" /></label>
      <label>Phone<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="For WhatsApp" /></label>
      <label>Invited from
        <select value={entryPoint} onChange={e => setEntryPoint(e.target.value)}>
          {ENTRY_POINTS.map(t => <option key={t} value={t}>{TIER_LABEL[t]}</option>)}
        </select>
      </label>
      <button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add guest'}</button>
      {err && <p className="note err">{err}</p>}
    </form>)
}

// WhatsApp carries most Lagos wedding invitations, so it gets equal billing with
// email rather than being a fallback.
function whatsappMessage(guest) {
  return `Hi ${guest.name.split(' ')[0]}, you're invited to ${COUPLE.bride} & ${COUPLE.groom}'s wedding. `
    + `Everything you need — the running order, what to wear and your entry pass — is here: ${inviteUrl(guest.code)}`
}

function GuestTable({ guests, onChanged }) {
  const [copied, setCopied] = useState('')
  const copy = async (key, text) => {
    await navigator.clipboard.writeText(text)
    setCopied(key); setTimeout(() => setCopied(''), 1600)
  }
  return (
    <section className="admin-sec" aria-label="Guests">
      <h2 className="h3">Guests</h2>
      <AddGuest onAdded={onChanged} />
      <div className="tablewrap">
        <table>
          <thead><tr><th>Name</th><th>Invited to</th><th>Reply</th><th>Coming to</th><th>Contact</th><th>Invite</th></tr></thead>
          <tbody>
            {guests.map(g => {
              const going = eventsFor(g.entryPoint).filter(e => (g.rsvpEvents || []).includes(e.id))
              return (
                <tr key={g.id}>
                  <td>{g.name}</td>
                  <td>{TIER_LABEL[g.entryPoint] || g.entryPoint}</td>
                  <td className={'reply reply-' + (g.rsvp || 'pending')}>
                    {g.rsvp === 'yes' ? 'Coming' : g.rsvp === 'no' ? 'Declined' : 'No reply'}
                  </td>
                  <td>{g.rsvp === 'yes' ? going.map(e => e.title).join(', ') : '—'}</td>
                  <td>{g.email || g.phone || <span className="muted">No contact</span>}</td>
                  <td className="row-actions">
                    <button className="btn line dark small" onClick={() => copy('l' + g.id, inviteUrl(g.code))}>
                      {copied === 'l' + g.id ? 'Copied' : 'Copy link'}
                    </button>
                    <button className="btn line dark small" onClick={() => copy('w' + g.id, whatsappMessage(g))}>
                      {copied === 'w' + g.id ? 'Copied' : 'WhatsApp'}
                    </button>
                    {g.inviteSentAt && <span className="sent">Sent</span>}
                  </td>
                </tr>)
            })}
          </tbody>
        </table>
      </div>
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
        <span className="eyebrow">Send invitations</span>
        <label>Who
          <select value={who} onChange={e => setWho(e.target.value)}>
            <option value="all">Everyone not yet invited</option>
            {ENTRY_POINTS.map(t => <option key={t} value={t}>{TIER_LABEL[t]}</option>)}
          </select>
        </label>

        <p className="count-line"><b>{emailable.length} guests will be emailed.</b></p>
        {whatsappOnly.length > 0 &&
          <p className="note">{whatsappOnly.length} has no email address — send {whatsappOnly.length === 1 ? 'them' : 'those'} the WhatsApp message from the table instead.</p>}
        {inTier.length !== notYetSent.length &&
          <p className="muted">{inTier.length - notYetSent.length} already invited, and will be skipped.</p>}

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
        <span className="eyebrow">{COUPLE.monogram} &middot; Admin</span>
        <div className="row">
          <button className="btn small" onClick={() => setSending(true)}>Send invitations</button>
          <a className="btn line dark small" href="#">Back to the site</a>
          <button className="btn line dark small" onClick={() => signOut().then(() => setUser(null))}>Sign out</button>
        </div>
      </header>
      <Headcount guests={guests} />
      <GuestTable guests={guests} onChanged={refresh} />
      {sending && <SendDialog guests={guests} onClose={() => setSending(false)} onSent={refresh} />}
    </div>)
}
