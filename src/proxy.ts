import { NextResponse, type NextRequest } from 'next/server'

import { appConfig } from '@/config/app-config'
import { SESSION_COOKIE_NAME } from '@/services/auth/constants'

const PROTECTED_PREFIXES = [
  appConfig.routes.dashboard,
  '/products',
  '/customers',
  '/suppliers',
  '/quotations',
  '/sales-orders',
  '/invoices',
  '/purchases',
  '/inventory',
  '/warehouses',
  '/stock-transfers',
  '/tiles',
  '/sanitaryware',
  '/projects',
  '/deliveries',
  '/payments',
  '/reports',
  '/staff',
  '/hr',
  '/settings',
]
const AUTH_ROUTES: string[] = [
  appConfig.routes.login,
  appConfig.routes.forgotPassword,
]

/**
 * Next.js 16 renamed `middleware` to `proxy`. The guard activates only after
 * real sessions exist (NEXT_PUBLIC_AUTH_ENABLED). When enabled it fails closed:
 * merchant module routes require a session cookie and signed-in users are
 * redirected away from auth routes. Re-verify authorization inside server
 * functions too.
 */
export function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_AUTH_ENABLED !== 'true') {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value)
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )

  if (isProtected && !hasSession) {
    const loginUrl = new URL(appConfig.routes.login, request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (AUTH_ROUTES.includes(pathname) && hasSession) {
    return NextResponse.redirect(new URL(appConfig.routes.dashboard, request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/products/:path*',
    '/customers/:path*',
    '/suppliers/:path*',
    '/quotations/:path*',
    '/sales-orders/:path*',
    '/invoices/:path*',
    '/purchases/:path*',
    '/inventory/:path*',
    '/warehouses/:path*',
    '/stock-transfers/:path*',
    '/tiles/:path*',
    '/sanitaryware/:path*',
    '/projects/:path*',
    '/deliveries/:path*',
    '/payments/:path*',
    '/reports/:path*',
    '/staff/:path*',
    '/hr/:path*',
    '/settings/:path*',
    '/login',
    '/forgot-password',
  ],
}
