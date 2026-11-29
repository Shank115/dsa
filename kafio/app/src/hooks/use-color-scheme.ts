/**
 * Kafio is light-only for now (user wants the whitish-cream look even when the phone is in dark mode).
 * The dark palette is kept in constants/theme.ts — to turn dark mode back on, re-export React Native's
 * `useColorScheme` here and set "userInterfaceStyle": "automatic" in app.json.
 */
export function useColorScheme(): 'light' | 'dark' {
  return 'light';
}
