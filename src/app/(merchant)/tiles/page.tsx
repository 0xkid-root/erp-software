import type { Metadata } from 'next'

import { TilesManagementPage } from '@/features/tiles'

export const metadata: Metadata = {
  title: 'Tiles Management',
  description:
    'Shade, caliber and batch-wise tile stock with per-product box conversion, partial-box sale and reservations.',
}

export default function Page() {
  return <TilesManagementPage />
}
