/**
 * Design tokens. Text colours are chosen to reach at least WCAG AA (4.5:1)
 * on both `background` and `surface`. Priority is always shown as a word
 * as well, so colour is never the only signal.
 */
export const palette = {
  light: {
    background: '#F6F7F9',
    surface: '#FFFFFF',
    text: '#0B0B0F',
    textMuted: '#4B5563',
    textDone: '#6B7280',
    border: '#D9DCE1',
    borderStrong: '#8B919B',
    accent: '#1F4FE0',
    onAccent: '#FFFFFF',
    accentSoft: '#E8EEFF',
    track: '#E5E7EB',
    high: '#C2410C',
    medium: '#1F4FE0',
    low: '#4B5563',
    overdue: '#C2410C',
    danger: '#B42318',
    onDanger: '#FFFFFF',
    scrim: 'rgba(5, 8, 20, 0.55)',
  },
  dark: {
    background: '#0B0B0F',
    surface: '#18181D',
    text: '#F4F4F5',
    textMuted: '#B4B8C0',
    textDone: '#8A8F98',
    border: '#2E3038',
    borderStrong: '#5A5E69',
    accent: '#7EA2FF',
    onAccent: '#0B0B0F',
    accentSoft: '#1E2742',
    track: '#2E3038',
    high: '#FF9F5A',
    medium: '#7EA2FF',
    low: '#B4B8C0',
    overdue: '#FF9F5A',
    danger: '#FF8A80',
    onDanger: '#0B0B0F',
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
} as const;

export type Colors = { [K in keyof typeof palette.light]: string };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 10, md: 14, lg: 16, xl: 20, pill: 999 } as const;

export const type = {
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '800' as const },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const },
  body: { fontSize: 16, lineHeight: 21, fontWeight: '500' as const },
  bodyStrong: { fontSize: 16, lineHeight: 21, fontWeight: '600' as const },
  meta: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '700' as const },
  sectionTitle: { fontSize: 13, lineHeight: 18, fontWeight: '700' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
} as const;

/** Minimum size for anything tappable. */
export const TOUCH = 44;

/** Content width on large screens (web, tablets). */
export const MAX_CONTENT_WIDTH = 720;
