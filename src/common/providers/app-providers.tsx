'use client'

import type { ReactNode } from 'react'

import { TooltipProvider } from '@/common/components/ui/tooltip'

import { ThemeProvider } from './theme-provider'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <TooltipProvider delay={200}>{children}</TooltipProvider>
    </ThemeProvider>
  )
}
