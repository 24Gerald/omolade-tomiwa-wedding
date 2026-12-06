import { config } from 'dotenv'
import pg from 'pg'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// The .env lives at the repository root, not beside this file. In deployment
// there is no file at all — Railway injects the variables — and config() is a
// no-op when the path is missing, so this is safe either way.
config({ path: join(dirname(fileURLToPath(import.meta.url)), '..', '.env') })

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.')

export const SCHEMA = process.env.DB_SCHEMA || 'wedding'

// Railway's proxy terminates TLS with a certificate this pool will not chain to
// a public root, which is normal for their managed Postgres. The connection is
// still encrypted; we just don't verify the chain.
const needsSsl = /rlwy\.net|railway|render|supabase|neon/.test(url)

export const pool = new pg.Pool({
  connectionString: url,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
})

// Every connection in the pool resolves unqualified names against our schema
// first, so queries read `guests` rather than `wedding.guests` everywhere.
pool.on('connect', client => { client.query(`SET search_path TO ${SCHEMA}, public`) })

export const query = (text, params) => pool.query(text, params)
