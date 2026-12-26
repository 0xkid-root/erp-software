import type { Metadata } from 'next'

import { ProjectListPage } from '@/features/projects'

export const metadata: Metadata = {
  title: 'Projects & Room Estimator',
  description: 'Site-wise tile projects with room-wise area, wastage, box rounding and cost estimates.',
}

export default function Page() {
  return <ProjectListPage />
}
