'use client'

import { useEffect, useRef, useState } from 'react'
import { currentUser, signIn } from '@/lib/admin-data'
import { DOORS, doorName, doorPhrase, verdictFor, findGuestByCode, checkinsAtDoor, recordCheckin } from '@/lib/door'
import { COUPLE } from '@/lib/config'
import { eventsFor } from '@/lib/access'

const DOOR_KEY = 'ot-door'
const PREFIX = 'OT1:'

/** Accepts a raw scan or a typed code; the QR carries an OT1: prefix. */
const cleanCode = raw => raw.trim().replace(/^OT1:/i, '').toLowerCase()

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
        <h1 className="gate-title">At the door</h1>
        <label className="field">Username<input value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck="false" required /></label>
        <label className="field">Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {err && <p className="note err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>)
}

function PickDoor({ onPick }) {
  return (
    <div className="door-pick">
      <h1 className="gate-title">Which door are you on?</h1>
      <p className="door-hint">The pass is checked against this door. You can change it later.</p>
      <div className="door-choices">
        {DOORS.map(d => <button key={d} className="btn door-btn" onClick={() => onPick(d)}>{doorName(d)}</button>)}
      </div>
    </div>)
}

// Camera scanning where the browser offers it. Everything still works without
// it — the code can always be typed, which is what an usher ends up doing when
// a screen is cracked or too dim to read.
function useCamera(onCode, active) {
  const videoRef = useRef(null)
  const [state, setState] = useState('idle')
  useEffect(() => {
    if (!active || typeof BarcodeDetector === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setState('unavailable'); return
    }
    let stream, raf, stop = false
    const detector = new BarcodeDetector({ formats: ['qr_code'] })
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stop) { stream.getTracks().forEach(t => t.stop()); return }
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setState('on')
        const tick = async () => {
          if (stop) return
          try {
            const found = await detector.detect(videoRef.current)
            if (found[0]?.rawValue) onCode(found[0].rawValue)
          } catch {}
          raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      } catch { setState('denied') }
    })()
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()) }
  }, [active, onCode])
  return { videoRef, state }
}

const WORDS = {
  admitted: { title: 'Admit', tone: 'yes' },
  refused: { title: 'Do not admit', tone: 'no' },
  repeat: { title: 'Do not admit', tone: 'no' },
  unknown: { title: 'Not recognised', tone: 'no' }
}

function Verdict({ verdict, door, onOverride, onClear }) {
  if (!verdict) return null
  const w = WORDS[verdict.state]
  const g = verdict.guest
  return (
    <div className={'verdict is-' + w.tone} role="status">
      <p className="verdict-word">{w.title}</p>
      {g && <p className="verdict-name">{g.name}</p>}
      {verdict.state === 'admitted' &&
        <p className="verdict-why">Invited to {eventsFor(g).map(e => e.title).join(', ')}</p>}
      {verdict.state === 'refused' &&
        <p className="verdict-why">Not invited to {doorPhrase(door)}.</p>}
      {verdict.state === 'repeat' &&
        <p className="verdict-why">Already admitted here at {new Date(verdict.at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}.</p>}
      {verdict.state === 'unknown' &&
        <p className="verdict-why">No guest carries that code. Check the spelling, or send them to the couple.</p>}
      <div className="verdict-actions">
        <button className="btn" onClick={onClear}>Next guest</button>
        {verdict.state === 'repeat' &&
          <button className="btn line" onClick={onOverride}>Let them in anyway</button>}
      </div>
    </div>)
}

export default function Scanner() {
  const [user, setUser] = useState(undefined)
  const [door, setDoor] = useState(() => { try { return localStorage.getItem(DOOR_KEY) } catch { return null } })
  const [code, setCode] = useState('')
  const [verdict, setVerdict] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { currentUser().then(setUser, () => setUser(null)) }, [])

  const pickDoor = d => { setDoor(d); try { localStorage.setItem(DOOR_KEY, d) } catch {} }

  async function check(raw) {
    const c = cleanCode(raw)
    if (!c || busy) return
    setBusy(true)
    try {
      const [guest, prior] = await Promise.all([findGuestByCode(c), checkinsAtDoor(door)])
      const v = verdictFor({ guest, door, prior })
      setVerdict(v)
      await recordCheckin({ guestId: guest?.id ?? null, door, result: v.state === 'admitted' ? 'admitted' : 'refused' })
    } catch { setVerdict({ state: 'unknown' }) }
    setBusy(false); setCode('')
  }

  async function override() {
    await recordCheckin({ guestId: verdict.guest.id, door, result: 'admitted', override: true })
    setVerdict({ ...verdict, state: 'admitted' })
  }

  const { videoRef, state: camera } = useCamera(check, !!user && !!door && !verdict)

  if (user === undefined) return null
  if (!user) return <SignIn onDone={setUser} />
  if (!door) return <PickDoor onPick={pickDoor} />

  return (
    <div className="scanner">
      <header className="scan-top">
        <span className="admin-mark">{COUPLE.monogram}</span>
        <button className="btn line dark small" onClick={() => pickDoor(null)}>{doorName(door)} &middot; change</button>
      </header>

      {!verdict && (
        <div className="scan-stage">
          {camera === 'on'
            ? <video ref={videoRef} className="scan-video" muted playsInline />
            : <p className="scan-hint">{camera === 'denied'
                ? 'No camera access. Type the code from the bottom of their pass.'
                : 'Type the code from the bottom of their pass.'}</p>}
          <form className="scan-form" onSubmit={e => { e.preventDefault(); check(code) }}>
            <label className="field">Code
              <input value={code} onChange={e => setCode(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck="false" />
            </label>
            <button className="btn" disabled={busy}>{busy ? 'Checking…' : 'Check'}</button>
          </form>
        </div>
      )}

      <Verdict verdict={verdict} door={door} onOverride={override} onClear={() => setVerdict(null)} />
    </div>)
}
