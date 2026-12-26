'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, PlusIcon, SaveIcon, Trash2Icon } from 'lucide-react'
import { z } from 'zod'

import { FormSection, InlineAlert } from '@/common/components/data'
import { Field } from '@/common/components/forms'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import { Button, buttonVariants } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { NativeSelect } from '@/common/components/ui/native-select'
import { Textarea } from '@/common/components/ui/textarea'
import { useZodForm } from '@/common/hooks/use-zod-form'
import { addDaysISO, cn, formatCurrency, formatNumber, todayISO } from '@/common/utils'
import type { Product } from '@/features/products/types/product.types'
import { createMockId } from '@/services/mock-store'
import { useMockDb } from '@/mocks/react'

import {
  previewProjectNumber,
  projectService,
} from '../services/project.service'
import {
  PROJECT_TYPE_LABELS,
  ROOM_TYPE_LABELS,
  type ProjectInput,
  type ProjectRoom,
  type ProjectType,
  type RoomType,
} from '../types/project.types'
import { estimateProject } from '../utils/project-views'

const roomSchema = z.object({
  id: z.string(),
  roomType: z.enum(['living-room', 'bedroom', 'kitchen', 'bathroom', 'balcony', 'other']),
  name: z.string().trim().min(1, 'Room name is required'),
  length: z.coerce.number().positive('Length must be greater than 0'),
  width: z.coerce.number().positive('Width must be greater than 0'),
  areaUnit: z.enum(['ft', 'm']),
  wastagePercent: z.coerce.number().min(0, 'Wastage cannot be negative').max(100, 'Wastage cannot exceed 100%'),
  tileProductId: z.string(),
})

const projectFormSchema = z
  .object({
    projectNumber: z.string().trim().min(3, 'Project number is required'),
    name: z.string().trim().min(2, 'Project name is required'),
    customerId: z.string().min(1, 'Select a customer'),
    location: z.string().trim().min(2, 'Project location is required'),
    projectType: z.enum(['residential', 'commercial', 'villa', 'apartment', 'renovation', 'other']),
    startDate: z.string().min(1, 'Start date is required'),
    expectedCompletion: z.string().min(1, 'Expected completion is required'),
    notes: z.string().trim(),
    rooms: z.array(roomSchema).min(1, 'Add at least one room or area'),
  })
  .refine((values) => values.expectedCompletion >= values.startDate, {
    message: 'Expected completion cannot be before the start date',
    path: ['expectedCompletion'],
  })

type ProjectFormValues = z.infer<typeof projectFormSchema>

function createRoom(): ProjectRoom {
  return {
    id: createMockId('room'),
    roomType: 'living-room',
    name: ROOM_TYPE_LABELS['living-room'],
    length: 10,
    width: 10,
    areaUnit: 'ft',
    wastagePercent: 8,
    tileProductId: '',
  }
}

export interface ProjectFormPageProps {
  projectId?: string
}

export function ProjectFormPage({ projectId }: ProjectFormPageProps) {
  const router = useRouter()
  const projects = useMockDb((state) => state.projects)
  const customers = useMockDb((state) => state.customers)
  const products = useMockDb((state) => state.products)
  const existing = projectId ? projects.find((project) => project.id === projectId) : undefined

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const tileProducts = useMemo(
    () =>
      products
        .filter((product) => product.productType === 'tile' && product.tileSpec && product.status !== 'discontinued')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products],
  )

  const initialValues = useMemo<ProjectFormValues>(() => {
    if (existing) {
      return {
        projectNumber: existing.projectNumber,
        name: existing.name,
        customerId: existing.customerId,
        location: existing.location,
        projectType: existing.projectType,
        startDate: existing.startDate,
        expectedCompletion: existing.expectedCompletion,
        notes: existing.notes,
        rooms: existing.rooms.map((room) => ({ ...room })),
      }
    }
    const today = todayISO()
    return {
      projectNumber: previewProjectNumber(today),
      name: '',
      customerId: '',
      location: '',
      projectType: 'residential',
      startDate: today,
      expectedCompletion: addDaysISO(today, 45),
      notes: '',
      rooms: [createRoom()],
    }
  }, [existing])

  const form = useZodForm<ProjectFormValues>(initialValues, projectFormSchema)
  const { values, setField, errors } = form

  const estimate = useMemo(
    () => estimateProject(values.rooms as ProjectRoom[], products),
    [values.rooms, products],
  )

  const roomsError =
    errors.rooms ?? Object.entries(errors).find(([key]) => key.startsWith('rooms.'))?.[1]

  function updateRoom(id: string, patch: Partial<ProjectRoom>) {
    setField(
      'rooms',
      values.rooms.map((room) => (room.id === id ? { ...room, ...patch } : room)),
    )
  }

  function handleRoomTypeChange(room: ProjectFormValues['rooms'][number], nextType: RoomType) {
    const previousLabel = ROOM_TYPE_LABELS[room.roomType]
    const nextLabel = ROOM_TYPE_LABELS[nextType]
    updateRoom(room.id, {
      roomType: nextType,
      name: room.name.trim() === '' || room.name === previousLabel ? nextLabel : room.name,
    })
  }

  const submit = form.handleSubmit(async (data) => {
    setSubmitError(null)
    setIsSaving(true)
    try {
      const input: ProjectInput = {
        projectNumber: data.projectNumber,
        name: data.name,
        customerId: data.customerId,
        location: data.location,
        projectType: data.projectType as ProjectType,
        startDate: data.startDate,
        expectedCompletion: data.expectedCompletion,
        notes: data.notes,
        rooms: data.rooms,
      }
      const saved = existing
        ? await projectService.update(existing.id, input)
        : await projectService.create(input)
      router.push(`/projects/${saved.id}`)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to save project.')
    } finally {
      setIsSaving(false)
    }
  })

  if (projectId && !existing) {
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

  if (existing && existing.status === 'completed') {
    return (
      <PageContainer>
        <PageHeader
          title={`${existing.name} is completed`}
          description="Completed projects are locked for editing so their estimate stays as delivered."
        />
        <div>
          <Link href={`/projects/${existing.id}`} className={cn(buttonVariants({ variant: 'outline' }))}>
            <ArrowLeftIcon aria-hidden="true" />
            Back to project
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={existing ? `Edit ${existing.name}` : 'New project'}
        description="Create a site project and estimate tile requirements room by room using each tile's sqft-per-box conversion."
        actions={
          <Link
            href={existing ? `/projects/${existing.id}` : '/projects'}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Cancel
          </Link>
        }
      />

      {submitError ? <InlineAlert tone="error">{submitError}</InlineAlert> : null}

      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <FormSection title="Project information">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Project name" htmlFor="project-name" required error={errors.name} className="sm:col-span-2">
                <Input
                  id="project-name"
                  value={values.name}
                  onChange={(event) => setField('name', event.target.value)}
                  placeholder="e.g. Sharma Villa — Jagatpura"
                />
              </Field>
              <Field label="Project number" htmlFor="project-number" required error={errors.projectNumber}>
                <Input
                  id="project-number"
                  value={values.projectNumber}
                  onChange={(event) => setField('projectNumber', event.target.value)}
                />
              </Field>
              <Field label="Customer" htmlFor="project-customer" required error={errors.customerId}>
                <NativeSelect
                  id="project-customer"
                  value={values.customerId}
                  onChange={(event) => setField('customerId', event.target.value)}
                >
                  <option value="">Select customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.businessName || customer.name} · {customer.mobile}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Project location" htmlFor="project-location" required error={errors.location}>
                <Input
                  id="project-location"
                  value={values.location}
                  onChange={(event) => setField('location', event.target.value)}
                  placeholder="Site address or area"
                />
              </Field>
              <Field label="Project type" htmlFor="project-type" required error={errors.projectType}>
                <NativeSelect
                  id="project-type"
                  value={values.projectType}
                  onChange={(event) => setField('projectType', event.target.value as ProjectType)}
                >
                  {(Object.keys(PROJECT_TYPE_LABELS) as ProjectType[]).map((type) => (
                    <option key={type} value={type}>
                      {PROJECT_TYPE_LABELS[type]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Start date" htmlFor="project-start" required error={errors.startDate}>
                <Input
                  id="project-start"
                  type="date"
                  value={values.startDate}
                  onChange={(event) => setField('startDate', event.target.value)}
                />
              </Field>
              <Field label="Expected completion" htmlFor="project-completion" required error={errors.expectedCompletion}>
                <Input
                  id="project-completion"
                  type="date"
                  value={values.expectedCompletion}
                  onChange={(event) => setField('expectedCompletion', event.target.value)}
                />
              </Field>
              <Field label="Notes" htmlFor="project-notes" error={errors.notes} className="sm:col-span-2 lg:col-span-3">
                <Textarea
                  id="project-notes"
                  rows={2}
                  value={values.notes}
                  onChange={(event) => setField('notes', event.target.value)}
                  placeholder="Scope, site contact, special instructions"
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            title="Room-wise estimator"
            description="Add each area separately. Enter dimensions in feet or metres; wastage is added before boxes are rounded up."
          >
            <div className="flex flex-col gap-3">
              {values.rooms.map((room, index) => {
                const roomEstimate = estimate.rooms[index]?.estimate
                const roomLabel = room.name || `Area ${index + 1}`
                return (
                  <div key={room.id} className="flex flex-col gap-3 rounded-lg border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        Area {index + 1} · {roomLabel}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${roomLabel}`}
                        disabled={values.rooms.length === 1}
                        onClick={() =>
                          setField(
                            'rooms',
                            values.rooms.filter((item) => item.id !== room.id),
                          )
                        }
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                      <Field label="Area type" htmlFor={`room-type-${room.id}`}>
                        <NativeSelect
                          id={`room-type-${room.id}`}
                          value={room.roomType}
                          onChange={(event) =>
                            handleRoomTypeChange(room, event.target.value as RoomType)
                          }
                        >
                          {(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((type) => (
                            <option key={type} value={type}>
                              {ROOM_TYPE_LABELS[type]}
                            </option>
                          ))}
                        </NativeSelect>
                      </Field>
                      <Field label="Area name" htmlFor={`room-name-${room.id}`} className="col-span-2">
                        <Input
                          id={`room-name-${room.id}`}
                          value={room.name}
                          onChange={(event) => updateRoom(room.id, { name: event.target.value })}
                        />
                      </Field>
                      <Field label="Length" htmlFor={`room-length-${room.id}`}>
                        <Input
                          id={`room-length-${room.id}`}
                          type="number"
                          min={0}
                          step="0.01"
                          value={room.length}
                          onChange={(event) =>
                            updateRoom(room.id, { length: Number(event.target.value) })
                          }
                        />
                      </Field>
                      <Field label="Width" htmlFor={`room-width-${room.id}`}>
                        <Input
                          id={`room-width-${room.id}`}
                          type="number"
                          min={0}
                          step="0.01"
                          value={room.width}
                          onChange={(event) =>
                            updateRoom(room.id, { width: Number(event.target.value) })
                          }
                        />
                      </Field>
                      <Field label="Unit" htmlFor={`room-unit-${room.id}`}>
                        <NativeSelect
                          id={`room-unit-${room.id}`}
                          value={room.areaUnit}
                          onChange={(event) =>
                            updateRoom(room.id, {
                              areaUnit: event.target.value as ProjectRoom['areaUnit'],
                            })
                          }
                        >
                          <option value="ft">Feet</option>
                          <option value="m">Metres</option>
                        </NativeSelect>
                      </Field>
                      <Field label="Wastage %" htmlFor={`room-wastage-${room.id}`}>
                        <Input
                          id={`room-wastage-${room.id}`}
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          value={room.wastagePercent}
                          onChange={(event) =>
                            updateRoom(room.id, { wastagePercent: Number(event.target.value) })
                          }
                        />
                      </Field>
                      <Field label="Tile product" htmlFor={`room-tile-${room.id}`} className="col-span-2 sm:col-span-3 lg:col-span-5">
                        <NativeSelect
                          id={`room-tile-${room.id}`}
                          value={room.tileProductId}
                          onChange={(event) =>
                            updateRoom(room.id, { tileProductId: event.target.value })
                          }
                        >
                          <option value="">No tile selected</option>
                          {tileProducts.map((product: Product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} · {product.tileSpec?.sqftPerBox} SQFT/box
                            </option>
                          ))}
                        </NativeSelect>
                      </Field>
                    </div>
                    {roomEstimate ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Area {formatNumber(roomEstimate.areaSqft)} sqft + {formatNumber(room.wastagePercent)}% wastage ={' '}
                        {formatNumber(roomEstimate.requiredSqft)} sqft required.
                        {roomEstimate.requiredBoxes != null
                          ? ` ceil(${roomEstimate.rawBoxes} boxes) = ${formatNumber(roomEstimate.requiredBoxes)} BOX · ${formatNumber(roomEstimate.requiredPieces ?? 0)} PCS · est. ${formatCurrency(roomEstimate.estimatedCost ?? 0)}`
                          : ' Select a tile product to calculate boxes and cost.'}
                      </p>
                    ) : null}
                  </div>
                )
              })}

              <div className="flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setField('rooms', [...values.rooms, createRoom()])}
                >
                  <PlusIcon aria-hidden="true" />
                  Add room / area
                </Button>
                {roomsError ? (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {roomsError}
                  </p>
                ) : null}
              </div>
            </div>
          </FormSection>
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
            <h2 className="text-sm font-semibold text-foreground">Estimate summary</h2>
            <dl className="flex flex-col gap-2">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Total area</dt>
                <dd className="tabular-nums">{formatNumber(estimate.totalAreaSqft)} SQFT</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Required tile area</dt>
                <dd className="tabular-nums">{formatNumber(estimate.totalRequiredSqft)} SQFT</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Required boxes</dt>
                <dd className="tabular-nums">{formatNumber(estimate.totalBoxes)} BOX</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Required pieces</dt>
                <dd className="tabular-nums">{formatNumber(estimate.totalPieces)} PCS</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-border pt-2 font-semibold">
                <dt>Estimated cost</dt>
                <dd className="tabular-nums">{formatCurrency(estimate.estimatedCost)}</dd>
              </div>
            </dl>
            {estimate.roomsWithoutTile > 0 ? (
              <p className="text-xs leading-relaxed text-warning">
                {estimate.roomsWithoutTile} area(s) do not have a tile selected yet, so boxes and cost
                exclude them.
              </p>
            ) : null}
            <p className="text-xs leading-relaxed text-muted-foreground">
              Boxes are rounded up per room with ceil(required sqft ÷ sqft per box). Cost = boxes ×
              tile selling price and excludes GST.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Button type="submit" disabled={isSaving}>
              <SaveIcon aria-hidden="true" />
              {isSaving ? 'Saving…' : existing ? 'Save changes' : 'Create project'}
            </Button>
            <Link
              href={existing ? `/projects/${existing.id}` : '/projects'}
              className={cn(buttonVariants({ variant: 'ghost' }), 'justify-center')}
            >
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </PageContainer>
  )
}
