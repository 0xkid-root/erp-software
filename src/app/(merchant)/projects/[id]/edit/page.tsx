import type { Metadata } from 'next'

import { ProjectFormPage } from '@/features/projects'

export const metadata: Metadata = {
  title: 'Edit project',
  description: 'Update project details and the room-wise tile estimate.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ProjectFormPage projectId={id} />
}
