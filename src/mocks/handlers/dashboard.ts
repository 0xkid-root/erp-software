import {
  mockDashboardActivities,
  mockDashboardStats,
  mockLowStockProducts,
  mockRecentInvoices,
  mockSalesOverview,
  mockTopSellingProducts,
  type MockSalesRangeKey,
  type MockSalesSeries,
} from '@/mocks/data/dashboard'
import { mockWorkspaceBusiness, mockWorkspaceUser } from '@/mocks/data/workspace'

import { defineMockHandler } from './mock-handler'

const IST_HOUR_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  hourCycle: 'h23',
})

function getGreeting(date: Date): string {
  const hour = Number(IST_HOUR_FORMATTER.format(date))
  if (hour < 12) {
    return 'Good morning'
  }
  if (hour < 17) {
    return 'Good afternoon'
  }
  return 'Good evening'
}

function toSalesSummary(
  key: MockSalesRangeKey,
  series: MockSalesSeries,
) {
  const total = series.points.reduce((sum, point) => sum + point.sales, 0)
  const changePercent = Number(
    (((total - series.previousTotal) / series.previousTotal) * 100).toFixed(1),
  )

  return {
    key,
    label: series.label,
    periodLabel: series.periodLabel,
    total,
    billCount: series.billCount,
    averageBill: Math.round(total / series.billCount),
    previousTotal: series.previousTotal,
    changePercent,
    points: series.points,
  }
}

/**
 * Aggregates the mock showroom records into the dashboard view model. Totals,
 * averages and period comparisons are derived here so the mock data stays
 * consistent when values are edited.
 */
function buildDashboardOverview() {
  const now = new Date()

  return {
    welcome: {
      ownerName: mockWorkspaceUser.name.split(' ')[0],
      businessName: mockWorkspaceBusiness.name,
      showroom: mockWorkspaceBusiness.branch,
      greeting: getGreeting(now),
      date: now.toISOString(),
    },
    stats: mockDashboardStats,
    sales: {
      today: toSalesSummary('today', mockSalesOverview.today),
      '7d': toSalesSummary('7d', mockSalesOverview['7d']),
      '30d': toSalesSummary('30d', mockSalesOverview['30d']),
      '12m': toSalesSummary('12m', mockSalesOverview['12m']),
    },
    recentInvoices: mockRecentInvoices,
    lowStock: mockLowStockProducts,
    topSelling: mockTopSellingProducts,
    activities: mockDashboardActivities,
  }
}

export const getDashboardOverview = defineMockHandler(buildDashboardOverview)
