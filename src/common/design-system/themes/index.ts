import { darkTheme } from './dark-theme'
import { lightTheme, type AppTheme } from './light-theme'

export { lightTheme, darkTheme, type AppTheme }

export const themes = {
  light: lightTheme,
  dark: darkTheme,
} as const

export type ThemeName = keyof typeof themes

export const DEFAULT_THEME: ThemeName = 'light'
