import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ModuleComingSoon } from '@/common/components/layouts'
import { appConfig } from '@/config/app-config'
import {
  findNavigationItemByHref,
  getMerchantNavigation,
  getNavigationSectionForItem,
} from '@/config/navigation'

interface ModulePlaceholderPageProps {
  params: Promise<{ slug: string[] }>
}

function resolvePlaceholderModule(slug: string[]) {
  const sections = getMerchantNavigation(appConfig.defaultIndustryId)
  const href = `/dashboard/${slug.join('/')}`
  const item = findNavigationItemByHref(sections, href)

  if (!item || item.status !== 'coming-soon') {
    return null
  }

  const section = getNavigationSectionForItem(sections, item.id)
  return { item, sectionLabel: section?.label }
}

export async function generateMetadata({
  params,
}: ModulePlaceholderPageProps): Promise<Metadata> {
  const { slug } = await params
  const resolved = resolvePlaceholderModule(slug)

  if (!resolved) {
    return { title: 'Not found' }
  }

  return {
    title: resolved.item.label,
    description: resolved.item.description,
  }
}

export default async function Page({ params }: ModulePlaceholderPageProps) {
  const { slug } = await params
  const resolved = resolvePlaceholderModule(slug)

  if (!resolved) {
    notFound()
  }

  return (
    <ModuleComingSoon
      module={resolved.item}
      sectionLabel={resolved.sectionLabel}
    />
  )
}
