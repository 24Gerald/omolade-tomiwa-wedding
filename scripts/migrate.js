import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { pool, SCHEMA } from '../lib/db.js'

const here = dirname(fileURLToPath(import.meta.url))

try {
  const sql = await readFile(join(here, 'migrate.sql'), 'utf8')
  await pool.query(sql)
  const { rows } = await pool.query(
    `SELECT table_name,
            (SELECT count(*) FROM information_schema.columns c
              WHERE c.table_schema = t.table_schema AND c.table_name = t.table_name) AS columns
       FROM information_schema.tables t
      WHERE table_schema = $1
      ORDER BY table_name`, [SCHEMA])
  console.log(`migrated into schema "${SCHEMA}":`)
  for (const r of rows) console.log(`  ${r.table_name} (${r.columns} columns)`)
} catch (err) {
  console.error('migration failed:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
