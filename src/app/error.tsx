'use client'

import Link from 'next/link'
import { useEffect } from 'react'

import { ErrorState } from '@/common/components/feedback'
import { PageContainer } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { cn } from '@/common/utils'
import { appConfig } from '@/config/app-config'

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[merchant-erp] route error', error)
  }, [error])

  return (
    <div className="flex min-h-svh flex-col">
      <PageContainer className="justify-center">
        <ErrorState
          title="This page hit an unexpected error"
          description="Try the action again. If it keeps failing, return to the foundation reference and check the route logs."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" onClick={reset}>
                Try again
              </Button>
              <Link
                href={appConfig.routes.home}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                Back to start
              </Link>
            </div>
          }
        />
      </PageContainer>
    </div>
  )
}
