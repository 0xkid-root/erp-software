import { PageContainer } from '@/common/components/layouts'

import { DashboardOverview } from '../components/dashboard-overview'
import { DashboardStats } from '../components/dashboard-stats'
import { LowStockProducts } from '../components/low-stock-products'
import { RecentActivities } from '../components/recent-activities'
import { RecentInvoices } from '../components/recent-invoices'
import { SalesOverview } from '../components/sales-overview'
import { TopSellingProducts } from '../components/top-selling-products'
import { getDashboardOverview } from '../services/dashboard.service'

export async function DashboardPage() {
  const data = await getDashboardOverview()

  return (
    <PageContainer className="gap-5 lg:gap-6">
      <DashboardOverview welcome={data.welcome} />
      <DashboardStats stats={data.stats} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="flex flex-col gap-5 lg:col-span-2 lg:gap-6">
          <SalesOverview sales={data.sales} />
          <RecentInvoices invoices={data.recentInvoices} />
        </div>
        <div className="flex flex-col gap-5 lg:gap-6">
          <TopSellingProducts products={data.topSelling} />
          <LowStockProducts products={data.lowStock} />
        </div>
      </div>

      <RecentActivities activities={data.activities} />
    </PageContainer>
  )
}
