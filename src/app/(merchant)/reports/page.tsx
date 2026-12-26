import type { Metadata } from 'next'

import { ReportsOverviewPage } from '@/features/reports'

export const metadata: Metadata = {
  title: 'Reports',
  description: 'Sales, purchase, GST, receivables, payables, inventory and product performance reports.',
}

export default function Page() {
  return <ReportsOverviewPage />
}
