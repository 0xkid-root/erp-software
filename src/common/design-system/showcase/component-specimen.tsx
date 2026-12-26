import { InboxIcon, SettingsIcon } from 'lucide-react'

import { EmptyState, LoadingState } from '@/common/components/feedback'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/common/components/ui/card'
import { Badge } from '@/common/components/ui/badge'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { Label } from '@/common/components/ui/label'

import { DialogSpecimen } from './dialog-specimen'
import { FoundationFormDemo } from './form-demo'

export function ComponentSpecimen() {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Core components
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A small sample from{' '}
          <code className="font-mono text-xs text-foreground">
            src/common/components
          </code>
          . Every component consumes semantic tokens only.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buttons &amp; badges</CardTitle>
            <CardDescription>
              Variants and sizes share one radius, weight and focus ring.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button>Primary action</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Delete</Button>
              <Button variant="link">Link</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="destructive">Overdue</Badge>
              <Badge variant="ghost">Ghost</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline">
                Small
              </Button>
              <Button variant="outline">Default</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" variant="outline" aria-label="Icon button specimen">
                <SettingsIcon />
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Form foundation</CardTitle>
            <CardDescription>
              React Hook Form bindings with a Zod schema resolver.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FoundationFormDemo />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inputs &amp; overlays</CardTitle>
            <CardDescription>
              Tokenised fields and an accessible confirmation dialog.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="specimen-gstin">GSTIN</Label>
              <Input id="specimen-gstin" placeholder="08ABCDE1234F1Z5" />
              <p className="text-xs text-muted-foreground">
                15-character GST identification number.
              </p>
            </div>
            <DialogSpecimen />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Empty &amp; loading states</CardTitle>
            <CardDescription>
              Consistent feedback for lists, tables and async routes.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <EmptyState
              icon={InboxIcon}
              title="No quotations yet"
              description="Quotations shared with customers will appear here."
              className="py-8"
            />
            <LoadingState label="Loading records…" className="py-4" />
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
