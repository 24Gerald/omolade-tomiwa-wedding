// Proves the connection works, and reports what is actually there.
import { pool, SCHEMA } from '../lib/db.js'

const q = async (label, sql) => {
  const { rows } = await pool.query(sql)
  return [label, rows]
}

try {
  const [, version] = await q('version', 'SELECT version()')
  const [, who] = await q('who', 'SELECT current_database() AS db, current_user AS usr')
  const { rows: schemas } = await pool.query(
    'SELECT schema_name FROM information_schema.schemata WHERE schema_name = $1', [SCHEMA])
  const { rows: tables } = await pool.query(
    'SELECT table_name FROM information_schema.tables WHERE table_schema = $1 ORDER BY table_name', [SCHEMA])

  console.log('connected:  yes')
  console.log('database:  ', who[0].db)
  console.log('user:      ', who[0].usr)
  console.log('postgres:  ', version[0].version.split(' ').slice(0, 2).join(' '))
  console.log('schema:    ', schemas.length ? `${SCHEMA} (exists)` : `${SCHEMA} (missing — run npm run migrate)`)
  console.log('tables:    ', tables.length ? tables.map(t => t.table_name).join(', ') : '(none yet)')
} catch (err) {
  console.error('connected:  NO')
  console.error('error:     ', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
