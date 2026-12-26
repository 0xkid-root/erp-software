export type MockStatFormat = 'currency' | 'number'

export type MockStatIcon =
  | 'sales'
  | 'monthly-sales'
  | 'outstanding'
  | 'purchases'
  | 'products'
  | 'low-stock'

export type MockStatTone = 'primary' | 'secondary' | 'warning' | 'destructive'

export type MockDeltaTone = 'positive' | 'negative' | 'neutral'

export interface MockDashboardStatDelta {
  direction: 'up' | 'down'
  value: string
  label: string
  tone: MockDeltaTone
}

export interface MockDashboardStat {
  id: string
  label: string
  value: number
  format: MockStatFormat
  icon: MockStatIcon
  tone: MockStatTone
  hint: string
  delta?: MockDashboardStatDelta
}

export type MockSalesRangeKey = 'today' | '7d' | '30d' | '12m'

export interface MockSalesPoint {
  label: string
  sales: number
}

export interface MockSalesSeries {
  key: MockSalesRangeKey
  label: string
  periodLabel: string
  billCount: number
  previousTotal: number
  points: MockSalesPoint[]
}

export type MockInvoicePaymentStatus =
  | 'paid'
  | 'pending'
  | 'partially-paid'
  | 'overdue'

export interface MockRecentInvoice {
  id: string
  invoiceNumber: string
  customerName: string
  invoiceDate: string
  amount: number
  status: MockInvoicePaymentStatus
}

export type MockStockUnit = 'BOX' | 'PCS' | 'SQFT' | 'SET'

export interface MockLowStockProduct {
  id: string
  name: string
  brand: string
  category: string
  availableQuantity: number
  unit: MockStockUnit
  reorderLevel: number
  status: 'low' | 'critical'
}

export interface MockTopSellingProduct {
  id: string
  name: string
  brand: string
  unitsSold: number
  unit: MockStockUnit
  salesValue: number
}

export type MockActivityType =
  | 'invoice'
  | 'customer'
  | 'purchase'
  | 'payment'
  | 'stock'

export interface MockDashboardActivity {
  id: string
  type: MockActivityType
  title: string
  description: string
  timeLabel: string
}

export const mockDashboardStats: MockDashboardStat[] = [
  {
    id: 'today-sales',
    label: "Today's Sales",
    value: 124650,
    format: 'currency',
    icon: 'sales',
    tone: 'primary',
    hint: 'Across 38 bills at the counter',
    delta: {
      direction: 'up',
      value: '12.4%',
      label: 'vs yesterday',
      tone: 'positive',
    },
  },
  {
    id: 'monthly-sales',
    label: 'Monthly Sales',
    value: 2874300,
    format: 'currency',
    icon: 'monthly-sales',
    tone: 'primary',
    hint: 'December 2026 · 412 bills',
    delta: {
      direction: 'up',
      value: '8.2%',
      label: 'vs last month',
      tone: 'positive',
    },
  },
  {
    id: 'outstanding',
    label: 'Total Outstanding',
    value: 934500,
    format: 'currency',
    icon: 'outstanding',
    tone: 'secondary',
    hint: 'Across 23 customer accounts',
    delta: {
      direction: 'up',
      value: '4.6%',
      label: '₹1.86L overdue',
      tone: 'negative',
    },
  },
  {
    id: 'purchases',
    label: 'Total Purchases',
    value: 1842000,
    format: 'currency',
    icon: 'purchases',
    tone: 'primary',
    hint: 'This month · 26 supplier bills',
    delta: {
      direction: 'down',
      value: '3.1%',
      label: 'vs last month',
      tone: 'neutral',
    },
  },
  {
    id: 'products',
    label: 'Total Products',
    value: 1248,
    format: 'number',
    icon: 'products',
    tone: 'primary',
    hint: 'Across 9 categories',
    delta: {
      direction: 'up',
      value: '16',
      label: 'added this month',
      tone: 'neutral',
    },
  },
  {
    id: 'low-stock',
    label: 'Low Stock Products',
    value: 14,
    format: 'number',
    icon: 'low-stock',
    tone: 'warning',
    hint: '5 items at critical level',
    delta: {
      direction: 'up',
      value: '3',
      label: 'since last week',
      tone: 'negative',
    },
  },
]

export const mockSalesOverview: Record<MockSalesRangeKey, MockSalesSeries> = {
  today: {
    key: 'today',
    label: 'Today',
    periodLabel: 'vs yesterday',
    billCount: 38,
    previousTotal: 110880,
    points: [
      { label: '10 AM', sales: 6200 },
      { label: '12 PM', sales: 14800 },
      { label: '2 PM', sales: 31200 },
      { label: '4 PM', sales: 22400 },
      { label: '6 PM', sales: 28650 },
      { label: '8 PM', sales: 21400 },
    ],
  },
  '7d': {
    key: '7d',
    label: 'Last 7 days',
    periodLabel: 'vs previous 7 days',
    billCount: 342,
    previousTotal: 1010900,
    points: [
      { label: 'Sun 20', sales: 148000 },
      { label: 'Mon 21', sales: 132500 },
      { label: 'Tue 22', sales: 167200 },
      { label: 'Wed 23', sales: 155800 },
      { label: 'Thu 24', sales: 189400 },
      { label: 'Fri 25', sales: 176300 },
      { label: 'Sat 26', sales: 124650 },
    ],
  },
  '30d': {
    key: '30d',
    label: 'Last 30 days',
    periodLabel: 'vs previous 30 days',
    billCount: 468,
    previousTotal: 2723109,
    points: [
      { label: '27 Nov', sales: 82000 },
      { label: '28 Nov', sales: 86500 },
      { label: '29 Nov', sales: 91200 },
      { label: '30 Nov', sales: 79800 },
      { label: '1 Dec', sales: 88400 },
      { label: '2 Dec', sales: 94600 },
      { label: '3 Dec', sales: 102500 },
      { label: '4 Dec', sales: 88700 },
      { label: '5 Dec', sales: 91400 },
      { label: '6 Dec', sales: 97600 },
      { label: '7 Dec', sales: 84100 },
      { label: '8 Dec', sales: 93300 },
      { label: '9 Dec', sales: 100800 },
      { label: '10 Dec', sales: 109500 },
      { label: '11 Dec', sales: 92600 },
      { label: '12 Dec', sales: 95800 },
      { label: '13 Dec', sales: 102300 },
      { label: '14 Dec', sales: 87900 },
      { label: '15 Dec', sales: 96700 },
      { label: '16 Dec', sales: 105400 },
      { label: '17 Dec', sales: 114800 },
      { label: '18 Dec', sales: 98900 },
      { label: '19 Dec', sales: 101600 },
      { label: '20 Dec', sales: 108200 },
      { label: '21 Dec', sales: 93200 },
      { label: '22 Dec', sales: 102900 },
      { label: '23 Dec', sales: 110800 },
      { label: '24 Dec', sales: 121500 },
      { label: '25 Dec', sales: 104200 },
      { label: '26 Dec', sales: 124650 },
    ],
  },
  '12m': {
    key: '12m',
    label: 'Last 12 months',
    periodLabel: 'vs previous 12 months',
    billCount: 4820,
    previousTotal: 26950925,
    points: [
      { label: 'Jan', sales: 2145000 },
      { label: 'Feb', sales: 1980000 },
      { label: 'Mar', sales: 2360000 },
      { label: 'Apr', sales: 2210000 },
      { label: 'May', sales: 2485000 },
      { label: 'Jun', sales: 2610000 },
      { label: 'Jul', sales: 2390000 },
      { label: 'Aug', sales: 2545000 },
      { label: 'Sep', sales: 2880000 },
      { label: 'Oct', sales: 3120000 },
      { label: 'Nov', sales: 2990000 },
      { label: 'Dec', sales: 2874300 },
    ],
  },
}

export const mockRecentInvoices: MockRecentInvoice[] = [
  {
    id: 'inv_0146',
    invoiceNumber: 'INV-2026-0146',
    customerName: 'Sharma Hardware & Sanitary',
    invoiceDate: '2026-12-26',
    amount: 84320,
    status: 'paid',
  },
  {
    id: 'inv_0147',
    invoiceNumber: 'INV-2026-0147',
    customerName: 'Meena Interiors',
    invoiceDate: '2026-12-25',
    amount: 36240,
    status: 'partially-paid',
  },
  {
    id: 'inv_0148',
    invoiceNumber: 'INV-2026-0148',
    customerName: 'Suresh Builders',
    invoiceDate: '2026-12-24',
    amount: 531000,
    status: 'pending',
  },
  {
    id: 'inv_0149',
    invoiceNumber: 'INV-2026-0149',
    customerName: 'Qureshi Contractors',
    invoiceDate: '2026-12-22',
    amount: 247800,
    status: 'overdue',
  },
  {
    id: 'inv_0150',
    invoiceNumber: 'INV-2026-0150',
    customerName: 'Lakshmi Traders',
    invoiceDate: '2026-12-21',
    amount: 151040,
    status: 'pending',
  },
]

export const mockLowStockProducts: MockLowStockProduct[] = [
  {
    id: 'ls_001',
    name: 'Glossy Vitrified Floor Tile 600 × 600 mm',
    brand: 'Everstone Ceramics',
    category: 'Vitrified Tiles',
    availableQuantity: 24,
    unit: 'BOX',
    reorderLevel: 40,
    status: 'low',
  },
  {
    id: 'ls_002',
    name: 'Bathroom Wall Tile 300 × 600 mm',
    brand: 'Everstone Ceramics',
    category: 'Wall Tiles',
    availableQuantity: 18,
    unit: 'BOX',
    reorderLevel: 30,
    status: 'low',
  },
  {
    id: 'ls_003',
    name: 'Wall-mounted Wash Basin',
    brand: 'AquaLine Bathware',
    category: 'Sanitaryware',
    availableQuantity: 12,
    unit: 'PCS',
    reorderLevel: 20,
    status: 'low',
  },
  {
    id: 'ls_004',
    name: 'Single Lever Wall Mixer',
    brand: 'AquaLine Bathware',
    category: 'Bath Fittings',
    availableQuantity: 6,
    unit: 'PCS',
    reorderLevel: 15,
    status: 'critical',
  },
  {
    id: 'ls_005',
    name: 'Anti-skid Parking Tile 400 × 400 mm',
    brand: 'Everstone Ceramics',
    category: 'Parking Tiles',
    availableQuantity: 320,
    unit: 'SQFT',
    reorderLevel: 900,
    status: 'critical',
  },
]

export const mockTopSellingProducts: MockTopSellingProduct[] = [
  {
    id: 'ts_001',
    name: 'Glossy Vitrified Floor Tile 600 × 600 mm',
    brand: 'Everstone Ceramics',
    unitsSold: 1240,
    unit: 'BOX',
    salesValue: 1463200,
  },
  {
    id: 'ts_002',
    name: 'Matt Finish Vitrified Tile 800 × 800 mm',
    brand: 'Everstone Ceramics',
    unitsSold: 610,
    unit: 'BOX',
    salesValue: 1189500,
  },
  {
    id: 'ts_003',
    name: 'One-piece Western Commode',
    brand: 'AquaLine Bathware',
    unitsSold: 74,
    unit: 'PCS',
    salesValue: 958300,
  },
  {
    id: 'ts_004',
    name: 'Ceramic Wall Tile 300 × 600 mm',
    brand: 'Everstone Ceramics',
    unitsSold: 845,
    unit: 'BOX',
    salesValue: 659100,
  },
  {
    id: 'ts_005',
    name: 'Wall-mounted Wash Basin',
    brand: 'AquaLine Bathware',
    unitsSold: 96,
    unit: 'PCS',
    salesValue: 350400,
  },
]

export const mockDashboardActivities: MockDashboardActivity[] = [
  {
    id: 'act_001',
    type: 'invoice',
    title: 'Invoice created',
    description: 'INV-2026-0150 raised for Lakshmi Traders · ₹1,51,040',
    timeLabel: 'Today, 11:40 am',
  },
  {
    id: 'act_002',
    type: 'payment',
    title: 'Payment received',
    description:
      '₹84,320 settled by Sharma Hardware & Sanitary against INV-2026-0146',
    timeLabel: 'Today, 10:55 am',
  },
  {
    id: 'act_003',
    type: 'stock',
    title: 'Stock updated',
    description:
      '120 BOX received for Glossy Vitrified Floor Tile 600 × 600 mm at Jaipur Main Godown',
    timeLabel: 'Today, 09:20 am',
  },
  {
    id: 'act_004',
    type: 'customer',
    title: 'New customer added',
    description: 'Bharat Bath Studio, Kota — wholesale account created',
    timeLabel: 'Yesterday, 05:10 pm',
  },
  {
    id: 'act_005',
    type: 'purchase',
    title: 'Purchase recorded',
    description: 'Purchase bill PB-2026-0087 from Cera Distributors · ₹4,26,500',
    timeLabel: 'Yesterday, 01:35 pm',
  },
  {
    id: 'act_006',
    type: 'payment',
    title: 'Payment received',
    description:
      '₹20,000 part payment from Meena Interiors against INV-2026-0147',
    timeLabel: '23 Dec, 04:05 pm',
  },
]
