import { FoundationShowcase } from '@/common/design-system/showcase'
import { appConfig } from '@/config/app-config'
import { industryConfigs } from '@/config/industry-config'

export default function Page() {
  const availableIndustries = Object.values(industryConfigs)
    .filter((industry) => industry.status === 'available')
    .map((industry) => industry.shortName)

  return (
    <FoundationShowcase
      appName={appConfig.name}
      version={appConfig.version}
      dashboardHref={appConfig.routes.dashboard}
      loginHref={appConfig.routes.login}
      availableIndustries={availableIndustries}
    />
  )
}
