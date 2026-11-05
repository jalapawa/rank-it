import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { DRINK_MODES, type DrinkMode } from '../store/settings';
import { colors, fonts, glow } from '../theme';
import { ShotIcon } from './icons';

const LABELS: Record<DrinkMode, string> = { off: 'No drinks', on: 'Drinks', heavy: 'Heavy' };

/** The drinking button on Home. Each tap steps off → on → heavy → off. */
export function DrinkToggle({ value, onChange }: { value: DrinkMode; onChange: (mode: DrinkMode) => void }) {
  const next = DRINK_MODES[(DRINK_MODES.indexOf(value) + 1) % DRINK_MODES.length];
  const on = value !== 'off';
  const heavy = value === 'heavy';

  return (
    <Pressable
      onPress={() => onChange(next)}
      accessibilityRole="button"
      accessibilityLabel={`Drinking game: ${LABELS[value]}. Tap for ${LABELS[next]}`}
      style={styles.row}
    >
      <View style={[styles.box, on && styles.boxOn, heavy && styles.boxHeavy]}>
        <ShotIcon color={on ? colors.gold : '#4A4580'} filled={on} size={heavy ? 26 : 22} />
        {heavy && (
          <>
            <Sparkle x={-6} y={-7} size={14} color={colors.pink} delay={0} />
            <Sparkle x={40} y={-5} size={11} color={colors.ice} delay={300} />
            <Sparkle x={42} y={30} size={13} color={colors.gold} delay={600} />
            <Sparkle x={-4} y={30} size={9} color={colors.ice} delay={900} />
          </>
        )}
      </View>
      {on && <Text style={[styles.label, heavy && styles.labelHeavy]}>{LABELS[value]}</Text>}
    </Pressable>
  );
}

/** A four-pointed star that twinkles on a loop. */
function Sparkle({ x, y, size, color, delay }: { x: number; y: number; size: number; color: string; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0, { duration: 650 })), -1));
    return () => cancelAnimation(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + 0.75 * t.value,
    transform: [{ scale: 0.6 + 0.5 * t.value }, { rotate: `${t.value * 45}deg` }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x, top: y }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: {
    width: 52,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { borderColor: colors.gold, boxShadow: glow(colors.gold, 14, '59') },
  boxHeavy: {
    borderWidth: 2,
    borderColor: colors.gold,
    backgroundColor: `${colors.gold}1F`,
    boxShadow: `0 0 0 1px ${colors.pink}, ${glow(colors.gold, 26, '8C')}`,
  },
  label: { fontFamily: fonts.display, fontSize: 15, color: colors.gold },
  labelHeavy: {
    fontFamily: fonts.displayBold,
    fontSize: 17,
    letterSpacing: 1,
    textTransform: 'uppercase',
    textShadowColor: `${colors.pink}CC`,
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 0 },
  },
});
