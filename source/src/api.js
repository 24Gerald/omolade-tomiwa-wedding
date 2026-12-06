// The one place that knows how to reach the API.
//
// The browser cannot open a Postgres connection, so every piece of data on this
// site arrives through here. VITE_API_URL is the only build-time variable the
// front end gets, and it is a plain URL — no secret is ever inlined.

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

/** True when there is an API to talk to. Without one, the site runs on fixtures. */
export const haveApi = () => !!API_URL

const TOKEN_KEY = 'ot-token'

export const token = {
  get() { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set(v) { try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY) } catch {} }
}

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

/**
 * One request. Throws ApiError on anything but 2xx, so callers can tell a
 * missing guest (404) from a refusal (403) from the network being down.
 */
export async function api(path, { method = 'GET', body, auth = false } = {}) {
  if (!API_URL) throw new ApiError(0, 'No API configured')
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const t = token.get()
    if (t) headers.Authorization = `Bearer ${t}`
  }
  let res
  try {
    res = await fetch(API_URL + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'Could not reach the server')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // An expired or rejected token should not leave the user half signed in.
    if (res.status === 401) token.set(null)
    throw new ApiError(res.status, data?.error || `Request failed (${res.status})`)
  }
  return data
}
