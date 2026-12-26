import {
  brandColors,
  lightThemeColors,
  type ThemeColors,
} from '../tokens/colors'

export interface AppTheme {
  name: 'light' | 'dark'
  colors: ThemeColors
  brand: typeof brandColors
}

export const lightTheme: AppTheme = {
  name: 'light',
  colors: lightThemeColors,
  brand: brandColors,
}
