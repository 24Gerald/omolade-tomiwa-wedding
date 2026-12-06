import SiteClient from '@/components/SiteClient'

// Anyone without a code. The story, the photographs, the day and the gift
// list — everything except the parts that differ per guest.
export default function PublicPage() {
  return <SiteClient guest={null} />
}
