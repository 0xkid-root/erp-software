import type { Metadata } from 'next'

import { StaffPage } from '@/features/staff'

export const metadata: Metadata = {
  title: 'Staff',
  description: 'Team members, roles and frontend permission summaries.',
}

export default function Page() {
  return <StaffPage />
}
