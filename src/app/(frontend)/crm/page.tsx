import type { Metadata } from 'next'
import { Crm } from '@/components/Crm'

export const metadata: Metadata = { title: 'Staff CRM', robots: { index: false, follow: false } }
export default function CrmPage() {
  return <Crm />
}
