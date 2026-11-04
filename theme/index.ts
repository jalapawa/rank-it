// Design tokens: screens say "pink", never "#FF2E97".

export const colors = {
  night: '#0B0A16',
  surface: '#16142B',
  raised: '#221F40',
  line: '#343061',
  ink: '#F5F3FF',
  muted: '#9C97C9',
  card: '#F7F6FF',
  cardInk: '#14122A',
  ice: '#22E4FF',
  electric: '#4D5BFF',
  violet: '#A34BFF',
  pink: '#FF2E97',
  red: '#FF3B5C',
} as const;

/** The low-to-high gradient used by every scale. */
export const scaleGradient = [colors.ice, colors.electric, colors.violet, colors.pink] as const;
export const scaleStops = [0, 0.35, 0.65, 1] as const;

/** Flame colors for spice levels 1–4. */
export const spiceColors = ['#FFB020', '#FF7A3D', '#FF2E97', '#FF3B5C'] as const;
export const spiceNames = ['Mild', 'Medium', 'Spicy', 'Wild'] as const;

export const fonts = {
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

/** A neon glow as a CSS-style box-shadow (React Native supports this on the new architecture). */
export const glow = (hex: string, radius = 24, alphaHex = '73') => `0 0 ${radius}px ${hex}${alphaHex}`;

/** Side padding that clears the camera notch in landscape. */
export const SIDE_GUTTER = 44;
