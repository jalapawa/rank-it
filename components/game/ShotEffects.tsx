import { useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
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

import { useT } from '../../i18n';
import { colors, fonts, glow } from '../../theme';
import { MugIcon, ShotIcon } from '../icons';

/** Small sip counter (a glass icon) pinned to a card's top-right corner. */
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
 * A big glass that pops up at `from`, then flies to `to` (a card's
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

/** Replaces the captain's sip counter when every card was wrong (heavy mode). */
export function ChugBadge({ x, y }: { x: number; y: number }) {
  const t = useT();
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = withSequence(withTiming(1.5, { duration: 180 }), withSpring(1, { damping: 7, stiffness: 200 }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }, { rotate: `${(1 - pop.value) * 30}deg` }] }));
  return (
    <Animated.View style={[styles.badge, styles.chug, { left: x - 44, top: y - BADGE / 2 }, style]} pointerEvents="none">
      <MugIcon color={colors.gold} size={20} />
      <Text style={[styles.badgeText, { color: colors.ink }]}>{t.board.chugBadge}</Text>
    </Animated.View>
  );
}

/** On the captain's card after a perfect round (heavy mode): sips to hand out. */
export function GiveBadge({ x, y, count }: { x: number; y: number; count: number }) {
  const t = useT();
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = withSequence(withTiming(1.4, { duration: 180 }), withSpring(1, { damping: 8, stiffness: 220 }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View style={[styles.badge, styles.give, { left: x - 44, top: y - BADGE / 2 }, style]} pointerEvents="none">
      <Text style={[styles.badgeText, { color: colors.ice }]}>{t.board.gives(count)}</Text>
      <ShotIcon color={colors.ice} size={16} filled />
    </Animated.View>
  );
}

const CONFETTI_COLORS = [colors.ice, colors.pink, colors.gold, colors.electric, colors.violet];

/** A burst of confetti from the top centre of the board, falling under gravity. */
export function Confetti({ width, height }: { width: number; height: number }) {
  // Random paths are fine here: this is decoration, not game state.
  const bits = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        vx: (Math.random() - 0.5) * width * 1.1,
        vy: -(0.35 + Math.random() * 0.55) * height,
        spin: (Math.random() - 0.5) * 900,
        size: 6 + Math.random() * 7,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: Math.random() * 160,
      })),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <>
      {bits.map((b, i) => (
        <ConfettiBit key={i} {...b} originX={width / 2} originY={height * 0.35} fall={height * 1.6} />
      ))}
    </>
  );
}

function ConfettiBit(props: {
  vx: number;
  vy: number;
  spin: number;
  size: number;
  color: string;
  delay: number;
  originX: number;
  originY: number;
  fall: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(props.delay, withTiming(1, { duration: 1700, easing: Easing.linear }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { vx, vy, spin, size, originX, originY, fall } = props;
  const style = useAnimatedStyle(() => {
    const k = t.value;
    return {
      opacity: k < 0.75 ? 1 : (1 - k) * 4,
      transform: [
        { translateX: originX + vx * k - size / 2 },
        { translateY: originY + vy * k + fall * k * k }, // thrown up, then gravity wins
        { rotate: `${spin * k}deg` },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.bit, { width: size, height: size * 0.55, backgroundColor: props.color }, style]}
    />
  );
}

/** A big word that zooms in over the board, holds, then fades away. */
export function BigMoment({ title, subtitle, color, icon }: { title: string; subtitle: string; color: string; icon?: ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withSequence(
      withSpring(1, { damping: 9, stiffness: 160 }),
      withDelay(1300, withTiming(2, { duration: 380 })),
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({
    opacity: t.value <= 1 ? Math.min(1, t.value * 2) : 2 - t.value,
    transform: [{ scale: t.value <= 1 ? 0.4 + 0.6 * t.value : 1 + 0.15 * (t.value - 1) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.moment, style]}>
      {icon}
      <Text style={[styles.momentTitle, { color, textShadowColor: `${color}CC` }]}>{title}</Text>
      <Text style={styles.momentSub}>{subtitle}</Text>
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
  chug: { minWidth: 88, borderColor: colors.red, backgroundColor: colors.wrongFace, boxShadow: glow(colors.red, 16, '99'), gap: 4 },
  give: { minWidth: 88, borderColor: colors.ice, boxShadow: glow(colors.ice, 14, '80'), gap: 4 },
  bit: { position: 'absolute', left: 0, top: 0, zIndex: 400, borderRadius: 2 },
  moment: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 450,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  momentTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 64,
    lineHeight: 76,
    letterSpacing: 3,
    textTransform: 'uppercase',
    textShadowRadius: 26,
    textShadowOffset: { width: 0, height: 0 },
  },
  momentSub: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
});
