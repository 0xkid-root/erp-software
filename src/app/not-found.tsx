import type { Metadata } from 'next'
import Link from 'next/link'
import { FileQuestionIcon } from 'lucide-react'

import { EmptyState } from '@/common/components/feedback'
import { PageContainer } from '@/common/components/layouts'
import { buttonVariants } from '@/common/components/ui/button'
import { cn } from '@/common/utils'
import { appConfig } from '@/config/app-config'

export const metadata: Metadata = {
  title: 'Page not found',
}

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <PageContainer className="justify-center">
        <EmptyState
          icon={FileQuestionIcon}
          title="Page not found"
          description="The page you are looking for does not exist yet. Modules are added route by route as each phase ships."
          action={
            <Link
              href={appConfig.routes.home}
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Back to foundation reference
            </Link>
          }
        />
      </PageContainer>
    </div>
  )
}
