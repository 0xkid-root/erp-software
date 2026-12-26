import { APP_CURRENCY, APP_LOCALE } from '@/common/constants'
import { DEFAULT_INDUSTRY_ID } from '@/config/industry-config'

export const appConfig = {
  name: 'Merchant ERP',
  shortName: 'Merchant',
  description:
    'Modular multi-industry ERP platform for Indian businesses — billing, inventory, purchases and operations on one shared foundation.',
  version: '0.3.0',
  locale: APP_LOCALE,
  currency: APP_CURRENCY,
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL ?? '',
  defaultIndustryId: DEFAULT_INDUSTRY_ID,
  routes: {
    home: '/',
    dashboard: '/dashboard',
    login: '/login',
    forgotPassword: '/forgot-password',
  },
} as const
