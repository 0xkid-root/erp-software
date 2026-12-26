import Link from 'next/link'
import { LayoutGridIcon } from 'lucide-react'

import { appConfig } from '@/config/app-config'

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="px-4 py-5 sm:px-6 lg:px-8">
        <Link
          href={appConfig.routes.home}
          className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LayoutGridIcon aria-hidden="true" className="size-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            {appConfig.name}
          </span>
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="px-4 pb-6 text-center text-xs text-muted-foreground sm:px-6">
        Phase 1 foundation build · Authentication arrives in a later phase.
      </footer>
    </div>
  )
}
