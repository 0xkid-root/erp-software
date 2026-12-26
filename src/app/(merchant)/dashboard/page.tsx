import type { Metadata } from 'next'

import { DashboardPage } from '@/features/dashboard'

export const metadata: Metadata = {
  title: 'Dashboard',
  description:
    'Daily sales, outstanding payments, stock alerts and recent showroom activity.',
}

export default function Page() {
  return <DashboardPage />
}
