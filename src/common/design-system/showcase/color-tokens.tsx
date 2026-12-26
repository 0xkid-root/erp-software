import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'
import { brandColors, lightThemeColors, statusColors } from '@/common/design-system/tokens'

const brandSwatches = [
  {
    name: 'Primary Blue',
    token: '--brand-primary',
    value: brandColors.primary,
    usage: 'Primary buttons and main actions',
  },
  {
    name: 'Secondary Cyan',
    token: '--brand-secondary',
    value: brandColors.secondary,
    usage: 'Secondary accents and highlights',
  },
  {
    name: 'Navy',
    token: '--brand-navy',
    value: brandColors.navy,
    usage: 'Headings and dark surfaces',
  },
] as const

const semanticSwatches = [
  { name: 'Success', token: '--success', value: statusColors.success },
  { name: 'Warning', token: '--warning', value: statusColors.warning },
  { name: 'Error', token: '--destructive', value: statusColors.error },
  { name: 'Info', token: '--info', value: statusColors.info },
  { name: 'Background', token: '--background', value: lightThemeColors.background },
  { name: 'Surface', token: '--card', value: lightThemeColors.card },
  { name: 'Border', token: '--border', value: lightThemeColors.border },
  { name: 'Body text', token: '--body', value: lightThemeColors.body },
  { name: 'Muted text', token: '--muted-foreground', value: lightThemeColors.mutedForeground },
] as const

export function ColorTokens() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Color tokens</CardTitle>
        <CardDescription>
          One approved palette shared by every industry module, portal and role in
          the platform.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Brand palette
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {brandSwatches.map((swatch) => (
              <div key={swatch.token} className="flex flex-col gap-2.5">
                <div
                  className="h-20 rounded-lg ring-1 ring-foreground/10"
                  style={{ backgroundColor: swatch.value }}
                />
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-foreground">{swatch.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {swatch.token} · {swatch.value}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {swatch.usage}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Semantic &amp; neutral tokens
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {semanticSwatches.map((swatch) => (
              <div key={swatch.token} className="flex flex-col gap-2">
                <div
                  className="h-12 rounded-lg ring-1 ring-foreground/10"
                  style={{ backgroundColor: swatch.value }}
                />
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs font-medium text-foreground">{swatch.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {swatch.token}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
          Components use semantic utilities such as{' '}
          <code className="font-mono text-foreground">bg-primary</code>,{' '}
          <code className="font-mono text-foreground">text-muted-foreground</code> and{' '}
          <code className="font-mono text-foreground">border-border</code>. Raw hex
          values live only in token definitions; dark-theme values switch
          automatically under the{' '}
          <code className="font-mono text-foreground">.dark</code> class.
        </p>
      </CardContent>
    </Card>
  )
}
