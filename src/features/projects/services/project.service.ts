import { mockDb } from '@/mocks/db'
import { formatDocumentNumber, takeDocumentNumber } from '@/mocks/numbering'
import { createMockId } from '@/services/mock-store'

import {
  PROJECT_STATUS_TRANSITIONS,
  type Project,
  type ProjectInput,
  type ProjectStatus,
} from '../types/project.types'

function validateInput(draft: ReturnType<typeof mockDb.getSnapshot>, input: ProjectInput) {
  if (input.name.trim().length < 2) {
    throw new Error('Enter a project name.')
  }
  if (!draft.customers.some((customer) => customer.id === input.customerId)) {
    throw new Error('Select a customer for this project.')
  }
  if (input.rooms.length === 0) {
    throw new Error('Add at least one room or area to estimate.')
  }
  for (const room of input.rooms) {
    if (room.name.trim().length === 0) {
      throw new Error('Every room needs a name.')
    }
    if (!Number.isFinite(room.length) || room.length <= 0) {
      throw new Error(`Enter a length greater than zero for ${room.name}.`)
    }
    if (!Number.isFinite(room.width) || room.width <= 0) {
      throw new Error(`Enter a width greater than zero for ${room.name}.`)
    }
    if (!Number.isFinite(room.wastagePercent) || room.wastagePercent < 0 || room.wastagePercent > 100) {
      throw new Error(`Wastage for ${room.name} must be between 0% and 100%.`)
    }
    if (room.tileProductId) {
      const tile = draft.products.find((product) => product.id === room.tileProductId)
      if (!tile || tile.productType !== 'tile') {
        throw new Error(`${room.name} references a product that is not a tile.`)
      }
    }
  }
}

export function previewProjectNumber(startDate: string): string {
  const state = mockDb.getSnapshot()
  return formatDocumentNumber(
    state.settings.numbering.projectPrefix,
    startDate,
    state.sequences.project,
  )
}

/** Project & room estimator service — mock-backed frontend prototype. */
export const projectService = {
  async create(input: ProjectInput): Promise<Project> {
    const now = new Date().toISOString()
    let created: Project | undefined

    mockDb.mutate((draft) => {
      validateInput(draft, input)
      const project: Project = {
        ...input,
        id: createMockId('prj'),
        projectNumber: takeDocumentNumber(
          draft,
          'project',
          draft.settings.numbering.projectPrefix,
          input.startDate,
        ),
        name: input.name.trim(),
        location: input.location.trim(),
        notes: input.notes.trim(),
        status: 'planning',
        createdAt: now,
        updatedAt: now,
      }
      draft.projects.unshift(project)
      created = project
    })

    if (!created) throw new Error('Project could not be saved.')
    return created
  },

  async update(id: string, input: ProjectInput): Promise<Project> {
    let updated: Project | undefined

    mockDb.mutate((draft) => {
      const index = draft.projects.findIndex((project) => project.id === id)
      if (index === -1) throw new Error('Project not found.')
      const current = draft.projects[index]
      if (current.status === 'completed') {
        throw new Error('Completed projects cannot be edited.')
      }
      validateInput(draft, input)
      draft.projects[index] = {
        ...current,
        ...input,
        name: input.name.trim(),
        location: input.location.trim(),
        notes: input.notes.trim(),
        updatedAt: new Date().toISOString(),
      }
      updated = draft.projects[index]
    })

    if (!updated) throw new Error('Project update failed.')
    return updated
  },

  async setStatus(id: string, status: ProjectStatus): Promise<Project> {
    let updated: Project | undefined

    mockDb.mutate((draft) => {
      const index = draft.projects.findIndex((project) => project.id === id)
      if (index === -1) throw new Error('Project not found.')
      const current = draft.projects[index]
      if (!PROJECT_STATUS_TRANSITIONS[current.status].includes(status)) {
        throw new Error(
          `A ${current.status.replace('-', ' ')} project cannot move to ${status.replace('-', ' ')}.`,
        )
      }
      draft.projects[index] = {
        ...current,
        status,
        updatedAt: new Date().toISOString(),
      }
      updated = draft.projects[index]
    })

    if (!updated) throw new Error('Project status update failed.')
    return updated
  },

  async remove(id: string): Promise<void> {
    mockDb.mutate((draft) => {
      if (!draft.projects.some((project) => project.id === id)) {
        throw new Error('Project not found.')
      }
      draft.projects = draft.projects.filter((project) => project.id !== id)
    })
  },
}
