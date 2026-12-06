import { notFound } from 'next/navigation'
import { findGuestByCode } from '@/lib/guests-server'
import SiteClient from '@/components/SiteClient'

// Rendered on the server, so the guest's own running order is in the HTML
// rather than arriving a round trip later. Matters on mobile data.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { code } = await params
  const guest = await findGuestByCode(code)
  return {
    title: guest ? `${guest.name} — Omolade & Tomiwa` : 'Omolade & Tomiwa',
    robots: { index: false, follow: false }   // invitations stay out of search
  }
}

export default async function GuestPage({ params }) {
  const { code } = await params
  const guest = await findGuestByCode(code)
  // An unknown code and a missing one land on the same public page, so nobody
  // can tell a near-miss from a miss.
  if (!guest) notFound()
  return <SiteClient guest={guest} />
}
