import { describe, expect, it } from 'vitest'

import { PERMISSIONS } from '@/config/permissions'
import {
  getNavigationBreadcrumbs,
  industryNavigation,
  merchantNavigation,
  type NavigationItem,
} from '@/config/navigation'

const items: NavigationItem[] = merchantNavigation.flatMap((section) => section.items)
const industryItems: NavigationItem[] = (industryNavigation['tiles-sanitaryware'] ?? []).flatMap(
  (section) => section.items,
)

describe('navigation configuration', () => {
  it('has unique item ids, hrefs and valid permissions', () => {
    const ids = items.map((item) => item.id)
    const hrefs = items.map((item) => item.href)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(hrefs).size).toBe(hrefs.length)

    const known = new Set<string>(Object.values(PERMISSIONS))
    for (const item of items) {
      expect(known.has(item.permission)).toBe(true)
      expect(item.href.startsWith('/')).toBe(true)
    }
  })

  it('builds unique, non-duplicated breadcrumbs for every route including detail pages', () => {
    const pathnames = [
      ...items.flatMap((item) => [item.href, `${item.href}/sample-id/edit`, `${item.href}/new`]),
      '/dashboard/purchase-orders',
      '/dashboard/contractors',
    ]

    for (const pathname of pathnames) {
      const trail = getNavigationBreadcrumbs(merchantNavigation, pathname)
      const ids = trail.map((crumb) => crumb.id)
      expect(new Set(ids).size, `duplicate crumb id on ${pathname}: ${ids.join(', ')}`).toBe(ids.length)

      const labels = trail.map((crumb) => crumb.label.toLowerCase())
      expect(new Set(labels).size, `duplicate crumb label on ${pathname}: ${labels.join(' › ')}`).toBe(
        labels.length,
      )
    }
  })

  it('contains the expected business modules and leaves only deferred modules coming soon', () => {
    const statusByHref = new Map(items.map((item) => [item.href, item.status]))
    expect(statusByHref.get('/dashboard')).toBe('available')
    expect(statusByHref.get('/purchases')).toBe('available')

    const industryStatusByHref = new Map(industryItems.map((item) => [item.href, item.status]))
    expect(industryStatusByHref.get('/tiles')).toBe('available')
    expect(industryStatusByHref.get('/sanitaryware')).toBe('available')

    const comingSoon = items.filter((item) => item.status === 'coming-soon').map((item) => item.href)
    expect(comingSoon.sort()).toEqual(['/dashboard/contractors', '/dashboard/purchase-orders'])
  })
})
