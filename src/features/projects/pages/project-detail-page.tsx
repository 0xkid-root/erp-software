'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import {
  DetailList,
  FormSection,
  InlineAlert,
  StatCard,
  StatusBadge,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { cn, formatCurrency, formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { projectService } from '../services/project.service'
import {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_TRANSITIONS,
  PROJECT_TYPE_LABELS,
  ROOM_TYPE_LABELS,
  type ProjectStatus,
} from '../types/project.types'
import { estimateProject, PROJECT_STATUS_TONES } from '../utils/project-views'

type PendingAction =
  | { type: 'status'; status: ProjectStatus }
  | { type: 'delete' }

const STATUS_ACTION_LABELS: Record<ProjectStatus, string> = {
  planning: 'Move to planning',
  'in-progress': 'Start / resume project',
  completed: 'Mark completed',
  'on-hold': 'Put on hold',
}

export interface ProjectDetailPageProps {
  projectId: string
}

export function ProjectDetailPage({ projectId }: ProjectDetailPageProps) {
  const router = useRouter()
  const project = useMockDb((state) => state.projects.find((item) => item.id === projectId))
  const customers = useMockDb((state) => state.customers)
  const products = useMockDb((state) => state.products)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const estimate = useMemo(
    () => (project ? estimateProject(project.rooms, products) : null),
    [project, products],
  )

  async function runPendingAction() {
    if (!project || !pendingAction) return
    setIsWorking(true)
    setActionError(null)
    try {
      if (pendingAction.type === 'delete') {
        await projectService.remove(project.id)
        router.push('/projects')
        return
      }
      await projectService.setStatus(project.id, pendingAction.status)
      setPendingAction(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update project.')
      setPendingAction(null)
    } finally {
      setIsWorking(false)
    }
  }

  if (!project || !estimate) {
    return (
      <PageContainer>
        <PageHeader
          title="Project not found"
          description="The project may have been deleted, or the page was reloaded which restores the mock data."
        />
        <div>
          <Link href="/projects" className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to projects
          </Link>
        </div>
      </PageContainer>
    )
  }

  const customer = customers.find((item) => item.id === project.customerId)
  const nextStatuses = PROJECT_STATUS_TRANSITIONS[project.status]

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link
          href="/projects"
          className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          All projects
        </Link>
        <PageHeader
          title={project.name}
          description={`${project.projectNumber} · ${customer?.businessName || customer?.name || 'Unknown customer'} · ${project.location}`}
          actions={
            <>
              {project.status !== 'completed' ? (
                <Link
                  href={`/projects/${project.id}/edit`}
                  className={cn(buttonVariants({ variant: 'outline' }))}
                >
                  <PencilIcon aria-hidden="true" />
                  Edit
                </Link>
              ) : null}
              {nextStatuses.map((status) => (
                <Button
                  key={status}
                  type="button"
                  variant={status === 'in-progress' || status === 'completed' ? 'default' : 'outline'}
                  onClick={() => setPendingAction({ type: 'status', status })}
                >
                  {STATUS_ACTION_LABELS[status]}
                </Button>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Delete project"
                onClick={() => setPendingAction({ type: 'delete' })}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </>
          }
        />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Areas estimated" value={formatNumber(project.rooms.length)} tone="primary" />
        <StatCard label="Required boxes" value={`${formatNumber(estimate.totalBoxes)} BOX`} hint={`${formatNumber(estimate.totalPieces)} PCS · ${formatNumber(estimate.totalRequiredSqft)} SQFT incl. wastage`} tone="primary" />
        <StatCard label="Estimated material cost" value={formatCurrency(estimate.estimatedCost, { fractionDigits: 0 })} hint="Boxes × tile selling price, excl. GST" tone="warning" />
        <StatCard
          label="Project status"
          value={
            <StatusBadge tone={PROJECT_STATUS_TONES[project.status]} className="text-sm">
              {PROJECT_STATUS_LABELS[project.status]}
            </StatusBadge>
          }
          hint={`Start ${formatDate(project.startDate)} · target ${formatDate(project.expectedCompletion)}`}
          tone="default"
        />
      </div>

      {estimate.roomsWithoutTile > 0 ? (
        <InlineAlert tone="warning">
          {estimate.roomsWithoutTile} area(s) have no tile product selected. Open Edit project to
          choose the tile and include their boxes and cost in the estimate.
        </InlineAlert>
      ) : null}

      <FormSection title="Project information">
        <DetailList
          items={[
            { term: 'Project number', value: project.projectNumber },
            { term: 'Project type', value: PROJECT_TYPE_LABELS[project.projectType] },
            { term: 'Project location', value: project.location },
            {
              term: 'Customer',
              value: customer ? (
                <Link href={`/customers/${customer.id}`} className="text-primary hover:underline">
                  {customer.businessName || customer.name}
                </Link>
              ) : (
                '—'
              ),
            },
            { term: 'Start date', value: formatDate(project.startDate) },
            { term: 'Expected completion', value: formatDate(project.expectedCompletion) },
            { term: 'Notes', value: project.notes || '—', fullWidth: true },
          ]}
        />
      </FormSection>

      <FormSection
        title="Room-wise tile estimator"
        description="Each area is calculated independently using its own tile's box configuration. Boxes are rounded up and the rounding expression is shown."
      >
        <div className="flex flex-col gap-4">
          {estimate.rooms.map(({ room, tile, estimate: roomEstimate }, index) => (
            <article key={room.id} className="flex flex-col gap-3 rounded-lg border border-border p-4">
              <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col">
                  <h3 className="text-sm font-semibold text-foreground">
                    {index + 1}. {room.name}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {ROOM_TYPE_LABELS[room.roomType]}
                    </span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(room.length)} × {formatNumber(room.width)} {room.areaUnit === 'ft' ? 'ft' : 'm'} ·{' '}
                    {formatNumber(room.wastagePercent)}% wastage ·{' '}
                    {tile ? `${tile.name} (${tile.tileSpec?.sqftPerBox} SQFT/box, ${tile.tileSpec?.piecesPerBox} PCS/box)` : 'No tile selected'}
                  </p>
                </div>
                <StatusBadge tone={roomEstimate.warning ? 'warning' : 'success'}>
                  {roomEstimate.requiredBoxes != null
                    ? `${formatNumber(roomEstimate.requiredBoxes)} BOX`
                    : 'Tile not selected'}
                </StatusBadge>
              </header>

              <ol className="flex flex-col gap-1 rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
                {roomEstimate.steps.map((step) => (
                  <li key={step.label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span>
                      <span className="font-medium text-foreground">{step.label}:</span>{' '}
                      <span className="font-mono">{step.formula}</span>
                    </span>
                    <span className="font-medium tabular-nums text-foreground">{step.value}</span>
                  </li>
                ))}
              </ol>

              {roomEstimate.warning ? (
                <p className="text-xs font-medium text-warning">{roomEstimate.warning}</p>
              ) : (
                <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div className="flex flex-col">
                    <dt className="text-muted-foreground">Area</dt>
                    <dd className="font-medium tabular-nums text-foreground">{formatNumber(roomEstimate.areaSqft)} SQFT</dd>
                  </div>
                  <div className="flex flex-col">
                    <dt className="text-muted-foreground">Required tile area</dt>
                    <dd className="font-medium tabular-nums text-foreground">{formatNumber(roomEstimate.requiredSqft)} SQFT</dd>
                  </div>
                  <div className="flex flex-col">
                    <dt className="text-muted-foreground">Required pieces</dt>
                    <dd className="font-medium tabular-nums text-foreground">{formatNumber(roomEstimate.requiredPieces ?? 0)} PCS</dd>
                  </div>
                  <div className="flex flex-col">
                    <dt className="text-muted-foreground">Estimated cost</dt>
                    <dd className="font-medium tabular-nums text-foreground">{formatCurrency(roomEstimate.estimatedCost ?? 0)}</dd>
                  </div>
                </dl>
              )}
            </article>
          ))}
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4">
          <h3 className="text-sm font-semibold text-foreground">Project estimate totals</h3>
          <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
            <div className="flex flex-col">
              <dt className="text-muted-foreground">Total area</dt>
              <dd className="font-medium tabular-nums text-foreground">{formatNumber(estimate.totalAreaSqft)} SQFT</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-muted-foreground">Required tile area</dt>
              <dd className="font-medium tabular-nums text-foreground">{formatNumber(estimate.totalRequiredSqft)} SQFT</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-muted-foreground">Total boxes</dt>
              <dd className="font-medium tabular-nums text-foreground">{formatNumber(estimate.totalBoxes)} BOX</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-muted-foreground">Total pieces</dt>
              <dd className="font-medium tabular-nums text-foreground">{formatNumber(estimate.totalPieces)} PCS</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-muted-foreground">Estimated cost</dt>
              <dd className="font-semibold tabular-nums text-foreground">{formatCurrency(estimate.estimatedCost)}</dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Calculations run in the Tiles industry utility layer. 1 m = 10.7639 sqft. Boxes are
            rounded up per room (never down). Estimated cost = required boxes × tile selling price
            and excludes GST, adhesive and labour.
          </p>
        </div>
      </FormSection>

      <ConfirmationDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null)
        }}
        title={
          pendingAction?.type === 'delete'
            ? 'Delete project?'
            : pendingAction
              ? `${STATUS_ACTION_LABELS[pendingAction.status]}?`
              : ''
        }
        description={
          pendingAction?.type === 'delete'
            ? `${project.name} and its room estimator will be removed from the mock data.`
            : pendingAction?.type === 'status'
              ? `The project will move from ${PROJECT_STATUS_LABELS[project.status]} to ${PROJECT_STATUS_LABELS[pendingAction.status]}. The room estimator is unchanged.`
              : undefined
        }
        confirmLabel={
          pendingAction?.type === 'delete'
            ? 'Delete project'
            : pendingAction?.type === 'status'
              ? STATUS_ACTION_LABELS[pendingAction.status]
              : 'Confirm'
        }
        variant={pendingAction?.type === 'delete' ? 'destructive' : 'default'}
        isConfirming={isWorking}
        onConfirm={runPendingAction}
      />
    </PageContainer>
  )
}
