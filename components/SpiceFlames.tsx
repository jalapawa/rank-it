import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { SUPER_SPICE, type Spice } from '../engine/types';
import { useT } from '../i18n';
import { chili, colors, fonts, glow, spiceColors } from '../theme';
import { useHaptic } from './haptics';
import { ChiliIcon, FLAME_PATH } from './icons';

const LEVELS: Spice[] = [1, 2, 3, 4];
/** How long to hold the flames (already on Wild) to unlock super spicy. */
const HOLD_MS = 5000;

// Plain values for the UI thread (worklets can't call glow()).
const HOT_BORDER = chili.fire;

/**
 * Four tappable flames; everything up to the chosen level lights up in that level's color.
 *
 * The secret: on Wild, press and hold any flame for 5 seconds. The box heats
 * up and shakes harder the longer you hold, then `onSuper` fires and the
 * flames turn into a chili. Tapping the chili goes back to Wild.
 */
export function SpiceFlames(props: { value: Spice; onChange: (s: Spice) => void; onSuper: () => void }) {
  const { value, onChange, onSuper } = props;
  const t = useT();
  const haptic = useHaptic();

  // Hold-to-unlock: the timer, a once-a-second buzz, and whether it fired
  // (so letting go afterwards isn't also treated as a tap).
  const heat = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ticker = useRef<ReturnType<typeof setInterval> | null>(null);
  const fired = useRef(false);

  const stopHold = () => {
    if (timer.current) clearTimeout(timer.current);
    if (ticker.current) clearInterval(ticker.current);
    timer.current = ticker.current = null;
    heat.value = withTiming(0, { duration: 200 });
  };
  useEffect(() => stopHold, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startHold = () => {
    fired.current = false;
    if (value !== 4) return;
    heat.value = withTiming(1, { duration: HOLD_MS, easing: Easing.in(Easing.quad) });
    ticker.current = setInterval(() => haptic('select'), 1000);
    timer.current = setTimeout(() => {
      fired.current = true;
      stopHold();
      haptic('success');
      onSuper();
    }, HOLD_MS);
  };

  // Nothing shows for the first 20% of the hold, so normal taps stay calm.
  const heatGlow = useAnimatedStyle(() => ({ opacity: Math.max(0, (heat.value - 0.2) / 0.8) }));
  const shake = useAnimatedStyle(() => ({
    transform: [{ translateX: heat.value > 0.2 ? Math.sin(heat.value * 160) * 2.5 * heat.value : 0 }],
  }));

  if (value === SUPER_SPICE) return <SuperChili onPress={() => onChange(4)} />;

  const lit = spiceColors[value - 1];
  return (
    <Animated.View style={[styles.box, shake]} accessibilityLabel={t.spice.level}>
      <Animated.View pointerEvents="none" style={[styles.heat, heatGlow]} />
      <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
        {t.spice.names[value - 1]}
      </Text>
      {LEVELS.map((level) => {
        const on = level <= value;
        return (
          <Pressable
            key={level}
            onPressIn={startHold}
            onPressOut={stopHold}
            onPress={() => {
              if (!fired.current) onChange(level);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.spice.flame(level, t.spice.names[level - 1])}
            accessibilityState={{ selected: level === value }}
            style={styles.flame}
          >
            <Svg width={24} height={26} viewBox="0 0 24 26">
              <Path
                d={FLAME_PATH}
                fill={on ? lit : 'none'}
                stroke={on ? lit : '#4A4580'}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

/** The secret level: one glowing, wobbling chili instead of the flames. Tap to go back to Wild. */
function SuperChili({ onPress }: { onPress: () => void }) {
  const t = useT();
  const beat = useSharedValue(0);
  useEffect(() => {
    beat.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 900 })), -1);
    return () => cancelAnimation(beat);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const wobble = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(beat.value - 0.5) * 14}deg` }, { scale: 1 + 0.08 * beat.value }],
  }));
  const pulse = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * beat.value }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.spice.superA11y}
      style={[styles.box, styles.superBox]}
    >
      <Animated.View pointerEvents="none" style={[styles.heat, pulse]} />
      <Text style={styles.superName}>{t.spice.superLabel}</Text>
      <Animated.View style={[styles.chili, wobble]}>
        <ChiliIcon size={30} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  // The glow that builds up while holding (and pulses on the chili).
  heat: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: HOT_BORDER,
    boxShadow: glow(chili.fire, 22, 'B3'),
  },
  name: { width: 60, fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  flame: { width: 34, height: 42, alignItems: 'center', justifyContent: 'center' },
  superBox: { paddingRight: 14, gap: 10, borderColor: chili.body, backgroundColor: `${chili.body}1A` },
  superName: {
    fontFamily: fonts.displayBold,
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: chili.core,
    textShadowColor: chili.body,
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 0 },
  },
  chili: { width: 32, height: 34, alignItems: 'center', justifyContent: 'center' },
});
