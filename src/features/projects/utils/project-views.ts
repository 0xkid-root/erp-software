import type { StatusTone } from '@/common/components/data'
import type { Product } from '@/features/products/types/product.types'
import {
  estimateRoom,
  getTileConversion,
  type RoomEstimateResult,
} from '@/industries/tiles-sanitaryware/tiles'

import type { Project, ProjectRoom, ProjectStatus } from '../types/project.types'

export const PROJECT_STATUS_TONES: Record<ProjectStatus, StatusTone> = {
  planning: 'info',
  'in-progress': 'warning',
  completed: 'success',
  'on-hold': 'neutral',
}

export interface RoomEstimateView {
  room: ProjectRoom
  tile: Product | undefined
  estimate: RoomEstimateResult
}

export interface ProjectEstimate {
  rooms: RoomEstimateView[]
  totalAreaSqft: number
  totalRequiredSqft: number
  totalBoxes: number
  totalPieces: number
  estimatedCost: number
  roomsWithoutTile: number
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Room-wise estimate for a project. All tile math (area, wastage, ceil boxes,
 * pieces, cost) runs in the Tiles industry utility using each tile's own
 * sqft-per-box conversion; this function only aggregates the results.
 */
export function estimateProject(
  rooms: readonly ProjectRoom[],
  products: readonly Product[],
): ProjectEstimate {
  const roomViews: RoomEstimateView[] = rooms.map((room) => {
    const product = room.tileProductId
      ? products.find((item) => item.id === room.tileProductId)
      : undefined
    const tile =
      product && product.productType === 'tile' && product.tileSpec
        ? { ...getTileConversion(product.tileSpec), sellingPrice: product.sellingPrice }
        : null

    return {
      room,
      tile: product,
      estimate: estimateRoom({
        length: room.length,
        width: room.width,
        areaUnit: room.areaUnit,
        wastagePercent: room.wastagePercent,
        tile,
      }),
    }
  })

  return {
    rooms: roomViews,
    totalAreaSqft: round2(roomViews.reduce((sum, view) => sum + view.estimate.areaSqft, 0)),
    totalRequiredSqft: round2(
      roomViews.reduce((sum, view) => sum + view.estimate.requiredSqft, 0),
    ),
    totalBoxes: roomViews.reduce((sum, view) => sum + (view.estimate.requiredBoxes ?? 0), 0),
    totalPieces: roomViews.reduce((sum, view) => sum + (view.estimate.requiredPieces ?? 0), 0),
    estimatedCost: round2(
      roomViews.reduce((sum, view) => sum + (view.estimate.estimatedCost ?? 0), 0),
    ),
    roomsWithoutTile: roomViews.filter((view) => view.estimate.warning !== null).length,
  }
}

export interface ProjectRow {
  project: Project
  customerName: string
  roomCount: number
  totalBoxes: number
  estimatedCost: number
  roomsWithoutTile: number
}

export function buildProjectRows(
  projects: readonly Project[],
  products: readonly Product[],
  customers: readonly { id: string; name: string; businessName: string }[],
): ProjectRow[] {
  return projects.map((project) => {
    const estimate = estimateProject(project.rooms, products)
    const customer = customers.find((item) => item.id === project.customerId)
    return {
      project,
      customerName: customer ? customer.businessName || customer.name : 'Unknown customer',
      roomCount: project.rooms.length,
      totalBoxes: estimate.totalBoxes,
      estimatedCost: estimate.estimatedCost,
      roomsWithoutTile: estimate.roomsWithoutTile,
    }
  })
}
