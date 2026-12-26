import {
  BlocksIcon,
  CheckIcon,
  DatabaseIcon,
  LayersIcon,
  PaletteIcon,
  PlugIcon,
  Table2Icon,
  type LucideIcon,
} from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'

interface ReadinessItem {
  icon: LucideIcon
  title: string
  detail: string
}

const readinessItems: ReadinessItem[] = [
  {
    icon: PaletteIcon,
    title: 'Design tokens',
    detail: 'Brand, status and semantic colors in code tokens and CSS variables.',
  },
  {
    icon: BlocksIcon,
    title: 'Component library',
    detail: 'Accessible shadcn/ui primitives built on Base UI, all token-driven.',
  },
  {
    icon: Table2Icon,
    title: 'Forms & tables',
    detail: 'React Hook Form bindings, Zod resolver, DataTable and pagination.',
  },
  {
    icon: PlugIcon,
    title: 'Service layer',
    detail: 'Typed API client with auth and storage contracts ready to implement.',
  },
  {
    icon: DatabaseIcon,
    title: 'Config & mocks',
    detail: 'App, navigation, permissions and typed mock data in one place.',
  },
  {
    icon: LayersIcon,
    title: 'Industry extensions',
    detail: 'Tiles & Sanitaryware registered as the first industry module.',
  },
]

export function ReadinessGrid() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Foundation at a glance</CardTitle>
        <CardDescription>
          Everything below is implemented and verified in Phase 1.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border">
          {readinessItems.map((item) => (
            <li key={item.title} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <item.icon aria-hidden="true" className="size-4" />
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <p className="text-sm font-medium text-foreground">{item.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
              </div>
              <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
