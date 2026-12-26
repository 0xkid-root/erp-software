import type { Metadata } from 'next'
import Link from 'next/link'

import { Badge } from '@/common/components/ui/badge'
import { buttonVariants } from '@/common/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'
import { cn } from '@/common/utils'
import { appConfig } from '@/config/app-config'

export const metadata: Metadata = {
  title: 'Forgot password',
}

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <Badge variant="outline" className="w-fit">
          Placeholder route
        </Badge>
        <CardTitle className="mt-1">Reset password</CardTitle>
        <CardDescription>
          Password recovery will be enabled with the authentication backend.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-body">
          No reset emails are sent in Phase 1. The route reserves the URL and
          layout used by the recovery flow.
        </p>
        <Link
          href={appConfig.routes.login}
          className={cn(buttonVariants({ variant: 'outline' }), 'w-fit')}
        >
          Back to sign in
        </Link>
      </CardContent>
    </Card>
  )
}
