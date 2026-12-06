// Create or change one of the two logins.
//   node set-password.js couple tomiwaomolade 'a-password'
//   node set-password.js usher  qr_omolade_tomiwa 'a-password'
//
// The password is hashed before it is stored; nothing readable is kept.
import { pool, query } from '../lib/db.js'
import { hashPassword } from '../lib/auth.js'

const [role, username, password] = process.argv.slice(2)

try {
  if (!['couple', 'usher'].includes(role) || !username || !password) {
    console.error("usage: node set-password.js <couple|usher> <username> '<password>'")
    process.exitCode = 1
  } else {
    await query(
      `INSERT INTO staff (role, username, password_hash, updated_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (role) DO UPDATE SET username = EXCLUDED.username,
                                        password_hash = EXCLUDED.password_hash,
                                        updated_at = now()`,
      [role, username.trim().toLowerCase(), await hashPassword(password)])
    console.log(`${role} login set: ${username.trim().toLowerCase()}`)
  }
} catch (err) {
  console.error('failed:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
