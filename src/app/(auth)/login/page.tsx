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
  title: 'Sign in',
}

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <Badge variant="outline" className="w-fit">
          Placeholder route
        </Badge>
        <CardTitle className="mt-1">Sign in</CardTitle>
        <CardDescription>
          The merchant sign-in screen will be connected once the backend
          authentication API is ready.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-body">
          This route exists so the auth layout, middleware guard and redirect
          target are wired from day one. No credentials are accepted in Phase 1.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={appConfig.routes.home}
            className={cn(buttonVariants(), 'flex-1')}
          >
            Back to foundation
          </Link>
          <Link
            href={appConfig.routes.forgotPassword}
            className={cn(buttonVariants({ variant: 'outline' }), 'flex-1')}
          >
            Forgot password
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
