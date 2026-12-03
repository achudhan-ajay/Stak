export const COLORS = {
  bg: '#090A0F',
  surface: '#11131B',
  surfaceElevated: '#181B26',
  surfaceGlass: 'rgba(18, 21, 30, 0.92)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  textPrimary: '#F4F6FB',
  textSecondary: '#9BA3B8',
  textMuted: '#5D657A',

  // Obsidian Dark Studio accents
  emerald: '#10F5A0',
  emeraldDim: 'rgba(16, 245, 160, 0.14)',
  coral: '#FF4D6D',
  coralDim: 'rgba(255, 77, 109, 0.14)',
  cyan: '#38BDF8',
  cyanDim: 'rgba(56, 189, 248, 0.14)',
  amber: '#F59E0B',
  amberDim: 'rgba(245, 158, 11, 0.14)',
  violet: '#A78BFA',
  violetDim: 'rgba(167, 139, 250, 0.14)',
  pink: '#F472B6',
  pinkDim: 'rgba(244, 114, 182, 0.14)',
  indigo: '#818CF8',
  indigoDim: 'rgba(129, 140, 248, 0.15)',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;
