import { cookies } from 'next/headers'

import { MerchantLayout } from '@/common/components/layouts'
import { SIDEBAR_COOKIE_NAME } from '@/common/constants'
import { registerMockWorkspaceService } from '@/mocks/workspace-service'
import { getWorkspaceShell } from '@/services/workspace'

registerMockWorkspaceService()

export default async function MerchantRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [shell, cookieStore] = await Promise.all([
    getWorkspaceShell(),
    cookies(),
  ])

  const defaultSidebarCollapsed =
    cookieStore.get(SIDEBAR_COOKIE_NAME)?.value === 'collapsed'

  return (
    <MerchantLayout
      shell={shell}
      defaultSidebarCollapsed={defaultSidebarCollapsed}
    >
      {children}
    </MerchantLayout>
  )
}
