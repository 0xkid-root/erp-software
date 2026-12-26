import type { Metadata } from 'next'

import { SanitarywareManagementPage } from '@/features/sanitaryware'

export const metadata: Metadata = {
  title: 'Sanitaryware Management',
  description:
    'Sanitaryware models, warranty and serial tracking, and a bathroom set builder for bathroom packages.',
}

export default function Page() {
  return <SanitarywareManagementPage />
}
