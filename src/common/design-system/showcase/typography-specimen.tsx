import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'
import {
  typographyScale,
  type TypographyToken,
} from '@/common/design-system/tokens/typography'

interface TypeSample {
  token: TypographyToken
  label: string
  className: string
  text: string
}

const samples: TypeSample[] = [
  {
    token: 'pageTitle',
    label: 'Page title',
    className: 'text-3xl font-bold tracking-tight text-foreground',
    text: 'Billing overview',
  },
  {
    token: 'sectionHeading',
    label: 'Section heading',
    className: 'text-xl font-semibold tracking-tight text-foreground',
    text: 'Sales & receivables',
  },
  {
    token: 'cardTitle',
    label: 'Card title',
    className: 'text-base font-semibold text-foreground',
    text: 'Today’s collections',
  },
  {
    token: 'body',
    label: 'Body text',
    className: 'text-sm leading-relaxed text-body',
    text: 'Track GST invoices, batch-wise stock and customer ledgers across every branch from one workspace.',
  },
  {
    token: 'supporting',
    label: 'Supporting text',
    className: 'text-sm leading-relaxed text-muted-foreground',
    text: 'Last synced 5 minutes ago from Jaipur Main Godown.',
  },
  {
    token: 'label',
    label: 'Label',
    className: 'text-sm font-medium text-foreground',
    text: 'Customer name',
  },
  {
    token: 'helper',
    label: 'Helper text',
    className: 'text-xs text-muted-foreground',
    text: 'Printed on quotations, invoices and dispatch slips.',
  },
]

export function TypographySpecimen() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Typography</CardTitle>
        <CardDescription>
          Inter is the single type family for the platform. Each role maps to a
          token in{' '}
          <code className="font-mono text-xs text-foreground">
            design-system/tokens/typography.ts
          </code>
          .
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border">
          {samples.map((sample) => {
            const spec = typographyScale[sample.token]
            return (
              <li
                key={sample.token}
                className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[190px_minmax(0,1fr)] sm:items-baseline sm:gap-6"
              >
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-foreground">{sample.label}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {spec.fontSize} / {spec.lineHeight} / {spec.fontWeight}
                  </p>
                </div>
                <p className={sample.className}>{sample.text}</p>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
