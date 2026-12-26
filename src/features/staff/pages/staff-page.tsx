'use client'

import { useMemo, useState } from 'react'
import {
  PencilIcon,
  PlusIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
  UserPlusIcon,
  UserXIcon,
  UsersIcon,
} from 'lucide-react'

import {
  ActionMenu,
  InlineAlert,
  ListToolbar,
  StatCard,
  StatusBadge,
  type ActionMenuItem,
} from '@/common/components/data'
import { ConfirmationDialog } from '@/common/components/feedback'
import { PageContainer, PageHeader } from '@/common/components/layouts'
import {
  DataTable,
  TablePagination,
  type DataTableColumn,
} from '@/common/components/tables'
import { Button } from '@/common/components/ui/button'
import { NativeSelect } from '@/common/components/ui/native-select'
import {
  useListController,
  type ListFilterConfig,
} from '@/common/hooks/use-list-controller'
import { formatDate, formatNumber } from '@/common/utils'
import { useMockDb } from '@/mocks/react'

import { StaffFormDialog } from '../components/staff-form-dialog'
import { staffService } from '../services/staff.service'
import {
  STAFF_ROLE_LABELS,
  STAFF_ROLE_PERMISSIONS,
  type StaffMember,
  type StaffRole,
} from '../types/staff.types'

export function StaffPage() {
  const staff = useMockDb((state) => state.staff)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const filters = useMemo<ListFilterConfig<StaffMember>[]>(
    () => [
      { key: 'role', getValue: (member) => member.role },
      { key: 'status', getValue: (member) => member.status },
    ],
    [],
  )

  const list = useListController<StaffMember>({
    items: staff,
    getSearchText: (member) => `${member.name} ${member.mobile} ${member.email} ${member.role}`,
    filters,
    getSortValue: (member, sortId) => {
      switch (sortId) {
        case 'name':
          return member.name
        case 'role':
          return STAFF_ROLE_LABELS[member.role]
        case 'joined':
          return member.joinedAt
        default:
          return null
      }
    },
    initialSort: { id: 'name', direction: 'asc' },
  })

  const stats = useMemo(
    () => ({
      total: staff.length,
      active: staff.filter((member) => member.status === 'active').length,
      owners: staff.filter((member) => member.role === 'business-owner' && member.status === 'active').length,
      inactive: staff.filter((member) => member.status === 'inactive').length,
    }),
    [staff],
  )

  async function toggleStatus(member: StaffMember) {
    setActionError(null)
    try {
      await staffService.toggleStatus(member.id)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update staff status.')
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await staffService.remove(deleteTarget.id)
      setDeleteTarget(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to delete staff member.')
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(member: StaffMember) {
    setEditing(member)
    setFormOpen(true)
  }

  function rowActions(member: StaffMember) {
    const actions: ActionMenuItem[] = [
      { id: 'edit', label: 'Edit employee', icon: PencilIcon, onSelect: () => openEdit(member) },
      {
        id: 'toggle',
        label: member.status === 'active' ? 'Deactivate' : 'Activate',
        icon: member.status === 'active' ? UserXIcon : UserCheckIcon,
        onSelect: () => void toggleStatus(member),
      },
      {
        id: 'delete',
        label: 'Delete employee',
        icon: Trash2Icon,
        variant: 'destructive',
        separatorBefore: true,
        onSelect: () => setDeleteTarget(member),
      },
    ]
    return <ActionMenu label={`Actions for ${member.name}`} actions={actions} />
  }

  const columns: DataTableColumn<StaffMember>[] = [
    {
      id: 'name',
      label: 'Employee',
      header: 'Employee',
      sortable: true,
      cell: (member) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{member.name}</span>
          <span className="text-xs text-muted-foreground">{member.email}</span>
        </div>
      ),
    },
    {
      id: 'mobile',
      label: 'Mobile',
      header: 'Mobile',
      cell: (member) => <span className="whitespace-nowrap tabular-nums">{member.mobile}</span>,
    },
    {
      id: 'dept',
      label: 'Department',
      header: 'Department / Designation',
      cell: (member) => (
        <div className="flex flex-col">
          <span className="text-foreground">{member.department || '-'}</span>
          <span className="text-xs text-muted-foreground">{member.designation || '-'}</span>
        </div>
      ),
    },
    {
      id: 'role',
      label: 'Role',
      header: 'Role',
      sortable: true,
      cell: (member) => (
        <StatusBadge tone={member.role === 'business-owner' ? 'info' : 'neutral'}>
          {STAFF_ROLE_LABELS[member.role]}
        </StatusBadge>
      ),
    },
    {
      id: 'permissions',
      label: 'Permissions summary',
      header: 'Permissions summary',
      cell: (member) => (
        <ul className="max-w-64 list-disc pl-4 text-xs leading-relaxed text-muted-foreground">
          {STAFF_ROLE_PERMISSIONS[member.role].slice(0, 2).map((permission) => (
            <li key={permission}>{permission}</li>
          ))}
          {STAFF_ROLE_PERMISSIONS[member.role].length > 2 ? (
            <li>+{STAFF_ROLE_PERMISSIONS[member.role].length - 2} more</li>
          ) : null}
        </ul>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      header: 'Status',
      cell: (member) => (
        <StatusBadge tone={member.status === 'active' ? 'success' : 'neutral'}>
          {member.status === 'active' ? 'Active' : 'Inactive'}
        </StatusBadge>
      ),
    },
    {
      id: 'joined',
      label: 'Joined',
      header: 'Joined',
      sortable: true,
      cell: (member) => <span className="whitespace-nowrap">{formatDate(member.joinedAt)}</span>,
    },
    {
      id: 'actions',
      label: 'Actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-10 text-right',
      headerClassName: 'w-10',
      cell: (member) => <div className="flex justify-end">{rowActions(member)}</div>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="Staff & Employees"
        description="Employee records, roles, employment details and permission summaries. Real authorization will be enforced by the backend later."
        actions={
          <Button type="button" onClick={openCreate}>
            <PlusIcon aria-hidden="true" />
            Add employee
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total staff" value={formatNumber(stats.total)} icon={<UsersIcon />} tone="primary" />
        <StatCard label="Active" value={formatNumber(stats.active)} icon={<UserPlusIcon />} tone="success" />
        <StatCard label="Business owners" value={formatNumber(stats.owners)} hint="At least one must stay active" icon={<ShieldCheckIcon />} tone="default" />
        <StatCard label="Inactive" value={formatNumber(stats.inactive)} icon={<UserXIcon />} tone="warning" />
      </div>

      {actionError ? <InlineAlert tone="error">{actionError}</InlineAlert> : null}

      <div className="flex flex-col gap-4">
        <ListToolbar
          searchValue={list.query}
          onSearchChange={list.setQuery}
          searchLabel="Search staff"
          searchPlaceholder="Search name, mobile, email or roleâ€¦"
          showReset={list.hasActiveFilters}
          onReset={list.resetFilters}
          filters={
            <>
              <NativeSelect
                aria-label="Filter by role"
                className="sm:w-44"
                value={list.filterValues.role}
                onChange={(event) => list.setFilter('role', event.target.value)}
              >
                <option value="">All roles</option>
                {(Object.keys(STAFF_ROLE_LABELS) as StaffRole[]).map((role) => (
                  <option key={role} value={role}>
                    {STAFF_ROLE_LABELS[role]}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Filter by status"
                className="sm:w-36"
                value={list.filterValues.status}
                onChange={(event) => list.setFilter('status', event.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </NativeSelect>
            </>
          }
        />

        <DataTable
          caption="Staff members with contact, role, permission summary and status"
          columns={columns}
          data={list.pageItems}
          getRowId={(member) => member.id}
          sort={list.sort}
          onSortChange={list.toggleSort}
          enableColumnVisibility={false}
        />

        <TablePagination
          page={list.page}
          pageSize={list.pageSize}
          totalItems={list.totalItems}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </div>

      <StaffFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        member={editing}
      />

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete employee?"
        description={
          deleteTarget
            ? `${deleteTarget.name} will be removed from the mock staff list. The only active business owner cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete employee"
        variant="destructive"
        isConfirming={isDeleting}
        onConfirm={confirmDelete}
      />
    </PageContainer>
  )
}
