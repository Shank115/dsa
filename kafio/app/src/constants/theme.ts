import '@/global.css';

import { Platform } from 'react-native';

/** Kafio palette — very light latte: cream, pale caramel → peach, warm orange-brown accents (D29). */
export const Colors = {
  light: {
    text: '#2A1A10', // brownish black
    textSecondary: '#76604F', // warm brown-grey
    label: '#3B2416', // section titles (DISTANCE, TYPE OF CAFE…): dark coffee
    background: '#FDF8F3', // near-white cream (not pure white)
    backgroundElement: '#F5E9DC',
    backgroundSelected: '#EFDECD',
    card: '#FFFFFF',
    border: '#EEDFD0',
    primary: '#B15F2E', // warm orange-brown: links, icons, labels (readable on cream)
    primaryText: '#FFFFFF',
    primarySoft: '#FCEEE2',
    accent: '#E07B3C',
    gradient: ['#F8DCC0', '#F5C4A1'] as const, // pale latte → light caramel-peach (buttons, selected chips)
    onGradient: '#3B2416',
    star: '#F2A33A',
    success: '#2E9E6A',
    danger: '#D64545',
    shadow: '#8A5A3A',
    isDark: false,
  },
  dark: {
    text: '#F8EEE6',
    textSecondary: '#BCA899',
    label: '#F3DCC8',
    background: '#17110D',
    backgroundElement: '#241A14',
    backgroundSelected: '#33251C',
    card: '#1E1611',
    border: '#3A2B21',
    primary: '#F0A877',
    primaryText: '#17110D',
    primarySoft: '#3A271B',
    accent: '#F7B283',
    gradient: ['#F3CFAE', '#EDB48C'] as const,
    onGradient: '#2B1A10',
    star: '#F7B955',
    success: '#5CCB91',
    danger: '#F2766B',
    shadow: '#000000',
    isDark: true,
  },
} as const;

/** Plus Jakarta Sans — one file per weight (custom fonts can't synthesise weights reliably on Android). */
export const FontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** fontWeight → matching Plus Jakarta Sans family */
export function fontFor(weight?: string | number): string {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : weight) || 400;
  if (w >= 800) return FontFamily.extrabold;
  if (w >= 700) return FontFamily.bold;
  if (w >= 600) return FontFamily.semibold;
  if (w >= 500) return FontFamily.medium;
  return FontFamily.regular;
}

type Palette = (typeof Colors)['light'];
/** colour tokens that are plain strings (excludes `gradient` / `isDark`) */
export type ThemeColor = { [K in keyof Palette]: Palette[K] extends string ? K : never }[keyof Palette];

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { sm: 10, md: 14, lg: 22, pill: 999 } as const;

export const MaxContentWidth = 720;
