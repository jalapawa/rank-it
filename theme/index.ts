// Design tokens: screens say "pink", never "#FF2E97".

export const colors = {
  night: '#0B0A16',
  surface: '#16142B',
  raised: '#221F40',
  line: '#343061',
  ink: '#F5F3FF',
  muted: '#9C97C9',
  card: '#F7F6FF',
  /** low/high scale labels printed on a white card (darker for contrast) */
  onCardLow: '#08809A',
  onCardHigh: '#C2116A',
  /** empty slot on the ranking board */
  slot: '#120F24',
  cardInk: '#14122A',
  ice: '#22E4FF',
  electric: '#4D5BFF',
  violet: '#A34BFF',
  pink: '#FF2E97',
  red: '#FF3B5C',
  /** card face when revealed out of order */
  wrongFace: '#2A1220',
  /** captain badge */
  gold: '#FFD24D',
} as const;

/** The low-to-high gradient used by every scale. */
export const scaleGradient = [colors.ice, colors.electric, colors.violet, colors.pink] as const;
export const scaleStops = [0, 0.35, 0.65, 1] as const;

/** Flame colors for spice levels 1–4, then the secret super level (the chili). */
export const spiceColors = ['#FFB020', '#FF7A3D', '#FF2E97', '#FF3B5C', '#FF2A12'] as const;
export const spiceNames = ['Mild', 'Medium', 'Spicy', 'Wild', 'Super wild'] as const;

/** Super spicy mode: the chili and its fire. */
export const chili = { body: '#FF2A12', stem: '#3DDC84', fire: '#FF7A1A', core: '#FFD23F' } as const;

/** One distinct color per player seat (up to 10 players). */
export const playerColors = [
  '#22E4FF',
  '#FF2E97',
  '#A34BFF',
  '#FFB020',
  '#7CFF6B',
  '#4D8BFF',
  '#FF5C6E',
  '#2EF2C1',
  '#FF8A3D',
  '#E7E3FF',
] as const;

/** Color for each revealed number, 1 (ice) → 10 (pink). */
export const numberRamp = [
  '#22E4FF',
  '#2FC8FF',
  '#3DA9FF',
  '#4D7BFF',
  '#5D5BFF',
  '#8250FF',
  '#A34BFF',
  '#CC3FD0',
  '#E836B5',
  '#FF2E97',
] as const;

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
