import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { chili } from '../theme';
import { FLAME_PATH } from './icons';
import { playSound } from './sounds';

const GAP = 54; // roughly one flame every this many points along an edge

interface Flame {
  x: number;
  y: number;
  size: number;
  /** Which way the flame points: into the screen from its edge */
  rotate: number;
  /** How far this flame shoots compared to the others (0.7–1.3) */
  reach: number;
}

/**
 * The super spicy unlock: a quick burst of fire from every edge of the
 * screen (well under a second), then it calls onDone.
 *
 * One shared value drives every flame, so starting it is cheap and the burst
 * begins right away. The sound is played from here, when the burst actually
 * starts, so the two stay in sync. Never blocks touches.
 */
export function FireBorder({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();

  // Decoration only, so plain Math.random is fine here.
  const flames = useMemo(() => {
    const out: Flame[] = [];
    const add = (x: number, y: number, rotate: number) =>
      out.push({ x, y, rotate, size: 56 + Math.random() * 30, reach: 0.7 + Math.random() * 0.6 });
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

  // 0 → 1: flames shoot in; 1 → 0: they die back down.
  const burst = useSharedValue(0);
  useEffect(() => {
    playSound('swipe');
    burst.value = withSequence(
      withTiming(1, { duration: 170, easing: Easing.out(Easing.back(2.2)) }),
      withTiming(0, { duration: 480, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
    return () => cancelAnimation(burst);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const heat = useAnimatedStyle(() => ({ opacity: Math.min(1, burst.value) }));

  const glow = `${chili.body}B3`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]}>
      {/* The heat: red flaring in from each edge. */}
      <Animated.View style={[StyleSheet.absoluteFill, heat]}>
        <LinearGradient colors={[glow, 'transparent']} style={[styles.edge, { top: 0 }]} />
        <LinearGradient colors={['transparent', glow]} style={[styles.edge, { bottom: 0 }]} />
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
      </Animated.View>
      {flames.map((f, i) => (
        <BurstFlame key={i} {...f} burst={burst} />
      ))}
    </View>
  );
}

function BurstFlame({ x, y, size, rotate, reach, burst }: Flame & { burst: SharedValue<number> }) {
  // The flame's base sits on the edge; it grows out from there.
  const style = useAnimatedStyle(() => {
    const grow = Math.max(0.001, burst.value * reach);
    return {
      opacity: Math.min(1, burst.value * 1.5),
      transform: [
        { translateX: x - size / 2 },
        { translateY: y - size },
        // rotate around the base (bottom centre): shift down, rotate, shift back up
        { translateY: size / 2 },
        { rotate: `${rotate}deg` },
        { translateY: -size / 2 },
        // grow from the base: scale, then push down so the bottom stays put
        { translateY: (size * (1 - grow)) / 2 },
        { scaleY: grow },
        { scaleX: 0.6 + 0.4 * Math.min(1, grow) },
      ],
    };
  });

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
  edge: { position: 'absolute', left: 0, right: 0, height: 100 },
  side: { position: 'absolute', top: 0, bottom: 0, width: 100 },
  flame: { position: 'absolute', left: 0, top: 0 },
  coreWrap: { position: 'absolute', left: 0, right: 0, bottom: 1, alignItems: 'center' },
});
