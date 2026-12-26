import type { Metadata } from 'next'

import { SettingsPage } from '@/features/settings'

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Business profile, GST details, numbering, tax, units and user preferences.',
}

export default function Page() {
  return <SettingsPage />
}
