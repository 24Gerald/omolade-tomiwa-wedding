import { query } from '@/lib/db.js'
import { json, handler } from '@/lib/route-helpers.js'
export const dynamic = 'force-dynamic'
// Only money that actually arrived, so the progress bars are not fiction.
export const GET = handler(async () => {
  const { rows } = await query(
    `SELECT gift_id, amount, giver_name, message, created_at
       FROM contributions WHERE status = 'paid' ORDER BY created_at`)
  return json(rows.map(r => ({
    giftId: r.gift_id, amount: r.amount, name: r.giver_name, message: r.message, at: r.created_at
  })))
})
