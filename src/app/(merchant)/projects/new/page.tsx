import type { Metadata } from 'next'

import { ProjectFormPage } from '@/features/projects'

export const metadata: Metadata = {
  title: 'New project',
  description: 'Create a project and estimate tile requirements room by room.',
}

export default function Page() {
  return <ProjectFormPage />
}
