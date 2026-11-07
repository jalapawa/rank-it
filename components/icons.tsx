import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { chili, colors } from '../theme';

interface IconProps {
  color: string;
  size?: number;
}

const stroke = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function GearIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={3} stroke={color} {...stroke} />
      <Path
        stroke={color}
        {...stroke}
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
      />
    </Svg>
  );
}

export function HomeIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path stroke={color} {...stroke} d="M3 11l9-8 9 8" />
      <Path stroke={color} {...stroke} d="M5 10v10h14V10" />
    </Svg>
  );
}

export function BackIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path stroke={color} {...stroke} d="M15 18l-6-6 6-6" />
    </Svg>
  );
}

export function CardsIcon({ color, size = 40 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={6} width={11} height={15} rx={2} stroke={color} {...stroke} strokeWidth={1.8} />
      <Path stroke={color} {...stroke} strokeWidth={1.8} d="M8 3h11a2 2 0 0 1 2 2v13" />
    </Svg>
  );
}

export function PhoneIcon({ color, size = 40 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={2} y={6} width={20} height={12} rx={3} stroke={color} {...stroke} strokeWidth={1.8} />
      <Circle cx={18} cy={12} r={1} stroke={color} {...stroke} strokeWidth={1.8} />
    </Svg>
  );
}

export function PeopleIcon({ color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={9} cy={8} r={3.5} stroke={color} {...stroke} />
      <Path stroke={color} {...stroke} d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <Path stroke={color} {...stroke} d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.4c1.8.8 3 2.9 3 5.6" />
    </Svg>
  );
}

/** A shot glass, optionally filled. */
export function ShotIcon({ color, size = 22, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {filled && <Path d="M6.6 9.5h10.8l-1.3 10.1a1.6 1.6 0 0 1-1.6 1.4H9.5a1.6 1.6 0 0 1-1.6-1.4z" fill={color} opacity={0.85} />}
      <Path stroke={color} {...stroke} d="M5 3.5h14l-2.2 16.2a1.6 1.6 0 0 1-1.6 1.3H8.8a1.6 1.6 0 0 1-1.6-1.3z" />
    </Svg>
  );
}

/** A beer mug with foam: the chug. */
export function MugIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5.5 9h10v10.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5z" fill={color} opacity={0.85} />
      <Path stroke={color} {...stroke} d="M5.5 9h10v10.5a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5zM15.5 11.5h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2" />
      <Path fill={colors.ink} d="M4.8 9.6c-1.3-.3-1.6-2.6.2-3.1.2-1.9 2.6-2.6 3.7-1.2 1-1.6 3.8-1.3 4.2.6 1.7-.3 2.9 1.6 1.8 2.9-.3.5-.9.8-1.5.8z" />
    </Svg>
  );
}

/** A chili pepper: the secret super spicy level. */
export function ChiliIcon({ size = 26, body = chili.body, stem = chili.stem }: { size?: number; body?: string; stem?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M15.6 8.2c2.6 1.6 3 5.4.2 8.6-2.9 3.4-7.4 4.9-11.6 4.3 3.3-1.6 6.2-4 7.5-7.4.9-2.4 1.5-4.9 3.9-5.5z"
        fill={body}
      />
      <Path d="M8.2 17.6c1.6-1.1 2.9-2.6 3.7-4.4" stroke={colors.ink} strokeWidth={1.2} strokeLinecap="round" opacity={0.5} fill="none" />
      <Path d="M13.6 8.6c.6-1.6 2.6-2.3 4.1-1.3 1 .7 1.2 1.9.8 2.9-1.1-.9-3-1.5-4.9-1.6z" fill={stem} />
      <Path d="M16.3 7c-.2-1.8.6-3.4 2.4-4" stroke={stem} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** A pencil: write your own. */
export function PenIcon({ color, size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path stroke={color} {...stroke} d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />
    </Svg>
  );
}

export const FLAME_PATH =
  'M12 1.5c.7 3.2 3.6 5.3 5.2 8.1A7 7 0 1 1 5 12.6c.7-2.2 2.2-3.7 3.3-4.7.2 1.7 1 3 2.2 3.4.7-3 1.4-6.2 1.5-9.8z';
