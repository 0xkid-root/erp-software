export type DashboardStatFormat = 'currency' | 'number'

export type DashboardStatIcon =
  | 'sales'
  | 'monthly-sales'
  | 'outstanding'
  | 'purchases'
  | 'products'
  | 'low-stock'

export type DashboardStatTone = 'primary' | 'secondary' | 'warning' | 'destructive'

export type DashboardDeltaTone = 'positive' | 'negative' | 'neutral'

export interface DashboardStatDelta {
  direction: 'up' | 'down'
  value: string
  label: string
  tone: DashboardDeltaTone
}

export interface DashboardStat {
  id: string
  label: string
  value: number
  format: DashboardStatFormat
  icon: DashboardStatIcon
  tone: DashboardStatTone
  hint: string
  delta?: DashboardStatDelta
}

export type SalesRangeKey = 'today' | '7d' | '30d' | '12m'

export interface SalesPoint {
  label: string
  sales: number
}

export interface SalesRangeSummary {
  key: SalesRangeKey
  label: string
  periodLabel: string
  total: number
  billCount: number
  averageBill: number
  previousTotal: number
  changePercent: number
  points: SalesPoint[]
}

export type SalesOverview = Record<SalesRangeKey, SalesRangeSummary>

export type InvoicePaymentStatus =
  | 'paid'
  | 'pending'
  | 'partially-paid'
  | 'overdue'

export interface RecentInvoice {
  id: string
  invoiceNumber: string
  customerName: string
  invoiceDate: string
  amount: number
  status: InvoicePaymentStatus
}

export type StockUnit = 'BOX' | 'PCS' | 'SQFT' | 'SET'

export type LowStockStatus = 'low' | 'critical'

export interface LowStockProduct {
  id: string
  name: string
  brand: string
  category: string
  availableQuantity: number
  unit: StockUnit
  reorderLevel: number
  status: LowStockStatus
}

export interface TopSellingProduct {
  id: string
  name: string
  brand: string
  unitsSold: number
  unit: StockUnit
  salesValue: number
}

export type DashboardActivityType =
  | 'invoice'
  | 'customer'
  | 'purchase'
  | 'payment'
  | 'stock'

export interface DashboardActivity {
  id: string
  type: DashboardActivityType
  title: string
  description: string
  timeLabel: string
}

export interface DashboardWelcome {
  ownerName: string
  businessName: string
  showroom: string
  greeting: string
  date: string
}

export interface DashboardOverview {
  welcome: DashboardWelcome
  stats: DashboardStat[]
  sales: SalesOverview
  recentInvoices: RecentInvoice[]
  lowStock: LowStockProduct[]
  topSelling: TopSellingProduct[]
  activities: DashboardActivity[]
}
