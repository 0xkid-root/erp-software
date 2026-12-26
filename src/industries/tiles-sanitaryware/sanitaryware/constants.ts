import type { SanitarywareProductType } from './types'

export const SANITARYWARE_PRODUCT_TYPE_LABELS: Record<SanitarywareProductType, string> = {
  'western-toilet': 'Western Toilet',
  'indian-toilet': 'Indian Toilet',
  'wash-basin': 'Wash Basin',
  faucet: 'Faucet / Mixer',
  shower: 'Shower',
  sink: 'Sink',
  'bathroom-accessory': 'Bathroom Accessory',
}

export const SANITARYWARE_PRODUCT_TYPE_OPTIONS: readonly SanitarywareProductType[] = [
  'western-toilet',
  'indian-toilet',
  'wash-basin',
  'faucet',
  'shower',
  'sink',
  'bathroom-accessory',
]

export const SANITARYWARE_WARRANTY_OPTIONS = [12, 24, 36, 60, 84, 120] as const
