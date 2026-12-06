'use client'

export default function Error({ error, reset }) {
  return (
    <div className="admin-gate">
      <div className="gate-card">
        <p className="admin-mark">O &amp; T</p>
        <h1 className="gate-title">Something went wrong</h1>
        <p>The page did not load. Try again, and tell us if it keeps happening.</p>
        <pre data-error style={{ whiteSpace: 'pre-wrap', fontSize: 12, opacity: .7, overflow: 'auto', maxHeight: 220 }}>
          {String(error?.message || error)}
          {error?.stack ? '\n\n' + error.stack.split('\n').slice(0, 6).join('\n') : ''}
        </pre>
        <button className="btn" onClick={reset}>Try again</button>
      </div>
    </div>)
}
