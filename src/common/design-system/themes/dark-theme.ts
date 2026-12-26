import {
  brandColors,
  darkThemeColors,
  type ThemeColors,
} from '../tokens/colors'
import type { AppTheme } from './light-theme'

export const darkTheme: AppTheme = {
  name: 'dark',
  colors: darkThemeColors satisfies ThemeColors,
  brand: brandColors,
}
