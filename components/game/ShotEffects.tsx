import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, fonts, glow } from '../../theme';
import { ShotIcon } from '../icons';

/** Small shot-glass counter pinned to a card's top-right corner. */
export function ShotBadge({ x, y, count }: { x: number; y: number; count: number }) {
  // Pop slightly each time the count goes up.
  const pop = useSharedValue(1);
  useEffect(() => {
    pop.value = withSequence(withTiming(1.35, { duration: 120 }), withSpring(1, { damping: 10, stiffness: 260 }));
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View style={[styles.badge, { left: x - BADGE / 2, top: y - BADGE / 2 }, style]} pointerEvents="none">
      <ShotIcon color={colors.gold} size={16} filled />
      <Text style={styles.badgeText}>{count}</Text>
    </Animated.View>
  );
}

const BADGE = 34;
const GLASS = 30;

/**
 * A big shot glass that pops up at `from`, then flies to `to` (a card's
 * corner) and shrinks into its counter. Calls onLand when it arrives.
 */
export function FlyingShot(props: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  delay?: number;
  onLand: () => void;
}) {
  const { from, to } = props;
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withDelay(
      props.delay ?? 0,
      withSequence(
        withTiming(0.3, { duration: 240, easing: Easing.out(Easing.back(2)) }), // pop up big
        withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(props.onLand);
        }),
      ),
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const style = useAnimatedStyle(() => {
    const grow = Math.min(1, t.value / 0.3); // 0 → 1 while appearing
    const fly = Math.max(0, (t.value - 0.3) / 0.7); // 0 → 1 while flying
    const x = from.x + (to.x - from.x) * fly;
    // A little arc: rise while travelling, come back down at the end.
    const y = from.y + (to.y - from.y) * fly - Math.sin(Math.PI * fly) * 60;
    const scale = (0.4 + 1.8 * grow) * (1 - 0.7 * fly);
    return {
      opacity: Math.min(1, grow * 2),
      transform: [{ translateX: x - GLASS / 2 }, { translateY: y - GLASS / 2 }, { scale }],
    };
  });

  return (
    <Animated.View style={[styles.flying, style]} pointerEvents="none">
      <ShotIcon color={colors.gold} size={GLASS} filled />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    zIndex: 200,
    minWidth: BADGE,
    height: BADGE,
    paddingHorizontal: 6,
    borderRadius: BADGE / 2,
    backgroundColor: colors.night,
    borderWidth: 2,
    borderColor: colors.gold,
    boxShadow: glow(colors.gold, 10, '66'),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  badgeText: { fontFamily: fonts.displayBold, fontSize: 14, color: colors.gold },
  flying: { position: 'absolute', left: 0, top: 0, zIndex: 300 },
});
