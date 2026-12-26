import type { BusinessSettings } from '@/features/settings/types/settings.types'

export const mockBusinessSettings: BusinessSettings = {
  businessName: 'Shree Ganesh Tiles & Sanitary',
  legalName: 'Shree Ganesh Traders',
  businessType: 'Proprietorship',
  gstin: '08AABCS1429P1ZQ',
  pan: 'AABCS1429P',
  phone: '+91 141 4055 210',
  email: 'accounts@shreeganeshtiles.example',
  website: 'www.shreeganeshtiles.example',
  addressLine1: 'Plot 14, Sikar Road',
  addressLine2: 'Vishwakarma Industrial Area',
  city: 'Jaipur',
  state: 'Rajasthan',
  pinCode: '302013',
  numbering: {
    invoicePrefix: 'INV',
    quotationPrefix: 'QTN',
    salesOrderPrefix: 'SO',
    purchasePrefix: 'PB',
    paymentPrefix: 'PAY',
    deliveryPrefix: 'DC',
    projectPrefix: 'PRJ',
    transferPrefix: 'TRF',
    adjustmentPrefix: 'ADJ',
  },
  tax: {
    defaultGstRate: 18,
    gstInclusivePricing: false,
    roundOffEnabled: true,
  },
  units: {
    defaultUnit: 'box',
    weightUnit: 'kg',
    dimensionUnit: 'mm',
  },
  invoiceTerms:
    'Goods once sold will not be taken back. Interest @18% p.a. is payable on delayed payments. Subject to Jaipur jurisdiction.',
  quotationTerms:
    'Prices are valid till the quoted date. Order confirmation is subject to stock availability at the time of dispatch.',
  preferences: {
    language: 'en-IN',
    dateFormat: 'dd MMM yyyy',
    defaultPageSize: 10,
    theme: 'light',
  },
}
