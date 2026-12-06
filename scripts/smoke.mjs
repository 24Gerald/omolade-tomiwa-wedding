// End-to-end check of the API against the real database.
//
// This is the second seam: the component tests mock the data layer, so nothing
// there would notice if a role check or a query were wrong. Run it against a
// running server:  BASE=http://localhost:3000 node scripts/smoke.mjs
import { config } from 'dotenv'
config()

const BASE = (process.env.BASE || 'http://localhost:3000').replace(/\/$/, '')
const API = BASE + '/api'
const COUPLE = process.env.SMOKE_COUPLE || 'tomiwaomolade'
const USHER = process.env.SMOKE_USHER || 'qr_omolade_tomiwa'

const post = (p, body, token) => fetch(API + p, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body)
})
const get = (p, token) => fetch(API + p, { headers: token ? { Authorization: `Bearer ${token}` } : {} })

const checks = []
const check = (name, pass, detail = '') => { checks.push({ name, pass, detail }); }

const couplePassword = process.env.SMOKE_COUPLE_PASSWORD
const usherPassword = process.env.SMOKE_USHER_PASSWORD
if (!couplePassword || !usherPassword) {
  console.error('Set SMOKE_COUPLE_PASSWORD and SMOKE_USHER_PASSWORD to run this.')
  process.exit(2)
}

const health = await get('/health').then(r => r.json()).catch(() => null)
check('API reachable and on the wedding schema', health?.ok === true && health.schema === 'wedding', JSON.stringify(health))

check('a wrong password is refused', (await post('/auth/login', { username: COUPLE, password: 'definitely-wrong' })).status === 401)
check('an unknown username is refused', (await post('/auth/login', { username: 'nobody-at-all', password: 'x' })).status === 401)

const couple = await (await post('/auth/login', { username: COUPLE, password: couplePassword })).json()
const usher = await (await post('/auth/login', { username: USHER, password: usherPassword })).json()
check('the couple sign in', couple.role === 'couple')
check('the door login signs in', usher.role === 'usher')

check('the guest list needs a token', (await get('/admin/guests')).status === 401)
check('the door login cannot read the guest list', (await get('/admin/guests', usher.token)).status === 403)
check('the door login cannot add a guest',
  (await post('/admin/guests', { name: 'Sneaky', entryPoint: 'church' }, usher.token)).status === 403)

const guests = await (await get('/admin/guests', couple.token)).json()
check('the couple read the guest list', Array.isArray(guests), `${guests?.length} guests`)

if (Array.isArray(guests) && guests.length) {
  const g = guests[0]
  const page = await get(`/guest/${g.code}`)
  check('a guest page resolves by exact code', page.status === 200)
  check('an unknown code gives nothing away', (await get('/guest/zzzzzzz')).status === 404)
  check('the door login may look a guest up', (await get(`/door/guest/${g.code}`, usher.token)).status === 200)
}

const bad = checks.filter(c => !c.pass)
for (const c of checks) console.log(`${c.pass ? 'ok  ' : 'FAIL'}  ${c.name}${c.detail ? `  (${c.detail})` : ''}`)
console.log(`\n${checks.length - bad.length}/${checks.length} passed`)
process.exitCode = bad.length ? 1 : 0
