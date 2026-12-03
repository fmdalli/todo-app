/**
 * Design tokens. Text colours are chosen to reach at least WCAG AA (4.5:1)
 * on both `background` and `surface`. Priority is always shown as a word
 * as well, so colour is never the only signal.
 */
export const palette = {
  light: {
    background: '#FFFFFF',
    surface: '#FFFFFF',
    /** Hairline between task rows. */
    separator: '#E6E8EC',
    /** Filled input fields (quick-add bar, search). */
    field: '#F1F3F6',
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
    separator: '#24262D',
    field: '#1C1D23',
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
  largeTitle: { fontSize: 34, lineHeight: 40, fontWeight: '800' as const, letterSpacing: -0.8 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '800' as const },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const },
  body: { fontSize: 16, lineHeight: 21, fontWeight: '500' as const },
  bodyStrong: { fontSize: 16, lineHeight: 21, fontWeight: '600' as const },
  taskTitle: { fontSize: 17, lineHeight: 23, fontWeight: '600' as const },
  meta: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '700' as const },
  sectionTitle: { fontSize: 14, lineHeight: 20, fontWeight: '800' as const },
} as const;

/** Minimum size for anything tappable. */
export const TOUCH = 44;

/** Content width on large screens (web, tablets). */
export const MAX_CONTENT_WIDTH = 720;

/**
 * Colours for lists. `fg` is used for icons and small accents on `soft`
 * (and on the normal surface), both reach at least 4.5:1.
 */
export const LIST_COLORS = {
  blue: { name: 'Blau', light: { fg: '#1F4FE0', soft: '#E8EEFF' }, dark: { fg: '#7EA2FF', soft: '#1E2742' } },
  green: { name: 'Grün', light: { fg: '#15803D', soft: '#DCFCE7' }, dark: { fg: '#4ADE80', soft: '#12301F' } },
  orange: { name: 'Orange', light: { fg: '#C2410C', soft: '#FFEDD5' }, dark: { fg: '#FF9F5A', soft: '#3A2412' } },
  red: { name: 'Rot', light: { fg: '#B42318', soft: '#FEE4E2' }, dark: { fg: '#FF8A80', soft: '#3A1715' } },
  purple: { name: 'Lila', light: { fg: '#7E22CE', soft: '#F3E8FF' }, dark: { fg: '#C084FC', soft: '#2C1A3F' } },
  pink: { name: 'Pink', light: { fg: '#BE185D', soft: '#FCE7F3' }, dark: { fg: '#F472B6', soft: '#3A1529' } },
  teal: { name: 'Türkis', light: { fg: '#0F766E', soft: '#CCFBF1' }, dark: { fg: '#2DD4BF', soft: '#0F2E2B' } },
  gray: { name: 'Grau', light: { fg: '#4B5563', soft: '#E5E7EB' }, dark: { fg: '#B4B8C0', soft: '#2E3038' } },
} as const;

export type ListColor = keyof typeof LIST_COLORS;
export const LIST_COLOR_KEYS = Object.keys(LIST_COLORS) as ListColor[];

/** Icons a list can have, with a German name for screen readers. */
export const LIST_ICON_NAMES = {
  'folder-outline': 'Ordner',
  'home-outline': 'Haus',
  'briefcase-outline': 'Aktentasche',
  'cart-outline': 'Einkaufswagen',
  'heart-outline': 'Herz',
  'barbell-outline': 'Sport',
  'book-outline': 'Buch',
  'airplane-outline': 'Reise',
  'gift-outline': 'Geschenk',
  'cash-outline': 'Geld',
  'paw-outline': 'Haustier',
  'construct-outline': 'Werkzeug',
  'school-outline': 'Schule',
  'people-outline': 'Familie',
  'star-outline': 'Stern',
  'leaf-outline': 'Garten',
} as const;

export const LIST_ICONS = Object.keys(LIST_ICON_NAMES) as (keyof typeof LIST_ICON_NAMES)[];
