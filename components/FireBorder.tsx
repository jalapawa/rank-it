import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { chili } from '../theme';
import { FLAME_PATH } from './icons';

const HOLD_MS = 1900;
const GAP = 38; // roughly one flame every this many points along an edge

interface Flame {
  x: number;
  y: number;
  size: number;
  /** Which way the flame points: into the screen from its edge */
  rotate: number;
  speed: number;
}

/**
 * The super spicy unlock: flames lick in from every edge of the screen with a
 * hot glow, then the whole thing burns out and calls onDone.
 * Covers the screen but never blocks touches.
 */
export function FireBorder({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();

  // Decoration only, so plain Math.random is fine here.
  const flames = useMemo(() => {
    const out: Flame[] = [];
    const add = (x: number, y: number, rotate: number) =>
      out.push({ x, y, rotate, size: 44 + Math.random() * 34, speed: 150 + Math.random() * 140 });
    for (let x = GAP / 2; x < width; x += GAP) {
      add(x, height, 0); // bottom edge, pointing up
      add(x, 0, 180); // top edge, pointing down
    }
    for (let y = GAP; y < height - GAP / 2; y += GAP) {
      add(0, y, 90); // left edge, pointing right
      add(width, y, -90); // right edge, pointing left
    }
    return out;
  }, [width, height]);

  const life = useSharedValue(0);
  useEffect(() => {
    life.value = withSequence(
      withTiming(1, { duration: 220 }),
      withDelay(
        HOLD_MS,
        withTiming(0, { duration: 700, easing: Easing.in(Easing.quad) }, (finished) => {
          if (finished) scheduleOnRN(onDone);
        }),
      ),
    );
    return () => cancelAnimation(life);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const fade = useAnimatedStyle(() => ({ opacity: life.value }));

  const glow = `${chili.body}B3`;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer, fade]}>
      {/* The heat: red fading in from each edge. */}
      <LinearGradient colors={[glow, 'transparent']} style={[styles.edge, { top: 0, height: 110 }]} />
      <LinearGradient colors={['transparent', glow]} style={[styles.edge, { bottom: 0, height: 110 }]} />
      <LinearGradient
        colors={[glow, 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.side, { left: 0 }]}
      />
      <LinearGradient
        colors={['transparent', glow]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.side, { right: 0 }]}
      />
      {flames.map((f, i) => (
        <FlickerFlame key={i} {...f} />
      ))}
    </Animated.View>
  );
}

function FlickerFlame({ x, y, size, rotate, speed }: Flame) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withSequence(withTiming(1, { duration: speed }), withTiming(0, { duration: speed * 1.2 })), -1);
    return () => cancelAnimation(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The flame's base sits on the edge; it stretches and sways from there.
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x - size / 2 },
      { translateY: y - size },
      // rotate around the base (bottom centre): shift down, rotate, shift back up
      { translateY: size / 2 },
      { rotate: `${rotate}deg` },
      { translateY: -size / 2 },
      { translateY: (size * (1 - (0.75 + 0.4 * t.value))) / 2 },
      { scaleY: 0.75 + 0.4 * t.value },
      { skewX: `${(t.value - 0.5) * 10}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.flame, { width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={FLAME_PATH} fill={chili.fire} />
      </Svg>
      <View style={styles.coreWrap}>
        <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
          <Path d={FLAME_PATH} fill={chili.core} />
        </Svg>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { zIndex: 1000 },
  edge: { position: 'absolute', left: 0, right: 0 },
  side: { position: 'absolute', top: 0, bottom: 0, width: 110 },
  flame: { position: 'absolute', left: 0, top: 0 },
  coreWrap: { position: 'absolute', left: 0, right: 0, bottom: 1, alignItems: 'center' },
});
