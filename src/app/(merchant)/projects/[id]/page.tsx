import type { Metadata } from 'next'

import { ProjectDetailPage } from '@/features/projects'

export const metadata: Metadata = {
  title: 'Project details',
  description: 'Project information and room-wise tile estimator with calculation steps.',
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ProjectDetailPage projectId={id} />
}
