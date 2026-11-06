import { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Player } from '../../engine/round';
import { useT } from '../../i18n';
import { colors, fonts, glow, numberRamp } from '../../theme';
import { slotAt, type Rect, type Spot } from './boardLayout';

const SPRING = { damping: 18, stiffness: 220, mass: 0.6 };

interface Props {
  player: Player;
  number: number;
  size: { w: number; h: number };
  /** Where the card rests right now (a slot or a tray spot). */
  home: Spot;
  draggable: boolean;
  faceUp: boolean;
  /** Revealed out of order (see wrongCards in the engine). */
  wrong?: boolean;
  /** For a wrong card once all are revealed: the seat (1-based) it truly belonged in. */
  belongsIn?: number;
  slots: Rect[];
  /** Shared with the slot outlines so the slot under a dragged card lights up. */
  hoverSlot: SharedValue<number>;
  /** `slot` is the slot that was lit when the card was let go (-1 for none). Returns true if the board changed. */
  onDrop: (playerId: string, slot: number, cx: number, cy: number) => boolean;
  onPress?: () => void;
}

/**
 * One player's card on the ranking board.
 *
 * The drag runs on the UI thread, and UI-thread code only sees values that
 * live in shared values. So everything the drag needs (card size, slot
 * positions, whether dragging is allowed) is mirrored into shared values and
 * kept current; nothing is captured once and left to go stale.
 */
export function BoardCard(props: Props) {
  const t = useT();
  const { player, size, home, slots, hoverSlot } = props;

  // Live mirrors of props for the UI thread.
  const sizeSV = useSharedValue(size);
  const slotsSV = useSharedValue(slots);
  const enabledSV = useSharedValue(props.draggable);

  // Where the card should rest, computed in JavaScript from the game state.
  // Kept in a ref (not a shared value) because JavaScript reads it back, and a
  // shared value written from JavaScript can still hold the old number for a moment.
  const target = { x: home.cx - size.w / 2, y: home.cy - size.h / 2, scale: home.scale };
  const targetRef = useRef(target);
  targetRef.current = target;

  const x = useSharedValue(home.cx - size.w / 2);
  const y = useSharedValue(home.cy - size.h / 2);
  const scale = useSharedValue(home.scale);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const dragging = useSharedValue(0);
  const flip = useSharedValue(props.faceUp ? 1 : 0);

  useEffect(() => {
    sizeSV.value = size;
    slotsSV.value = slots;
    enabledSV.value = props.draggable;
  }, [size, slots, props.draggable]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Glide to wherever the game currently says this card belongs. */
  const settle = useCallback(() => {
    const t = targetRef.current;
    x.value = withSpring(t.x, SPRING);
    y.value = withSpring(t.y, SPRING);
    scale.value = withSpring(t.scale, SPRING);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Whenever the game gives this card a new home, glide there.
  useEffect(() => {
    settle();
  }, [target.x, target.y, target.scale, settle]);

  useEffect(() => {
    flip.value = withTiming(props.faceUp ? 1 : 0, { duration: 380 });
  }, [props.faceUp]); // eslint-disable-line react-hooks/exhaustive-deps

  // Always call the newest onDrop, never one captured in an earlier render.
  const onDropRef = useRef(props.onDrop);
  onDropRef.current = props.onDrop;

  // Back on the JS thread after release: let the game decide.
  const handleDrop = useCallback(
    (slot: number, cx: number, cy: number) => {
      const changed = onDropRef.current(player.id, slot, cx, cy);
      if (!changed) settle(); // nothing changed: fly back home
      // Safety net: once React has applied the new state, make sure the card
      // sits exactly where the game says it is.
      // (If the card is grabbed again meanwhile, the drag simply takes over.)
      setTimeout(settle, 150);
    },
    [player.id, settle], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const finish = () => {
    'worklet';
    dragging.value = 0;
    const s = sizeSV.value;
    const cx = x.value + s.w / 2;
    const cy = y.value + s.h / 2;
    // The same calculation as the highlight, so what lights up is where it goes.
    const slot = slotAt(slotsSV.value, cx, cy);
    hoverSlot.value = -1;
    scheduleOnRN(handleDrop, slot, cx, cy);
  };

  const pan = usePanGesture({
    enabled: enabledSV,
    onActivate: () => {
      'worklet';
      dragging.value = 1;
      startX.value = x.value;
      startY.value = y.value;
      scale.value = withSpring(1.08, SPRING);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = startX.value + e.translationX;
      y.value = startY.value + e.translationY;
      const s = sizeSV.value;
      hoverSlot.value = slotAt(slotsSV.value, x.value + s.w / 2, y.value + s.h / 2);
    },
    onDeactivate: () => {
      'worklet';
      if (dragging.value) finish();
    },
    // Called however the gesture ends (also if it's cancelled), so a card can never stay "lifted".
    onFinalize: () => {
      'worklet';
      if (dragging.value) finish();
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    zIndex: dragging.value ? 100 : 1,
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
      // A flip without 3D: squash to nothing at the halfway point, then open again.
      { scaleX: Math.max(0.001, Math.abs(Math.cos(Math.PI * flip.value))) },
    ],
  }));
  const backStyle = useAnimatedStyle(() => ({ opacity: flip.value < 0.5 ? 1 : 0 }));
  const faceStyle = useAnimatedStyle(() => ({ opacity: flip.value < 0.5 ? 0 : 1 }));

  const numberColor = numberRamp[Math.min(9, Math.max(0, props.number - 1))];

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, { width: size.w, height: size.h }, cardStyle]}>
        <Animated.View
          style={[
            styles.side,
            styles.back,
            { borderColor: player.color, boxShadow: glow(player.color, 10, '4D') },
            backStyle,
          ]}
        >
          <Text style={styles.backName} numberOfLines={1}>
            {player.name}
          </Text>
          <Text style={[styles.question, { color: player.color }]}>?</Text>
        </Animated.View>
        <Animated.View
          style={[
            styles.side,
            styles.face,
            props.wrong
              ? { borderColor: colors.red, borderWidth: 3, backgroundColor: colors.wrongFace }
              : { borderColor: numberColor, boxShadow: glow(numberColor, 6, '40') },
            faceStyle,
          ]}
        >
          {props.wrong && (
            <Text style={styles.wrongMark} accessibilityLabel={t.board.wrong}>
              ✕
            </Text>
          )}
          <Text style={[styles.number, { color: numberColor }, props.wrong && { opacity: 0.75 }]}>{props.number}</Text>
          {props.belongsIn !== undefined && <Text style={styles.belongsIn}>→ {props.belongsIn}</Text>}
          <Text style={styles.faceName} numberOfLines={1}>
            {player.name}
          </Text>
        </Animated.View>
        {props.onPress && (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={props.onPress}
            accessibilityRole="button"
            accessibilityLabel={
              props.faceUp
                ? t.board.cardA11y(player.name, props.number) +
                  (props.wrong ? t.board.wrongA11y : '') +
                  (props.belongsIn !== undefined ? t.board.belongedA11y(props.belongsIn) : '')
                : t.board.revealA11y(player.name)
            }
          />
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: 0, top: 0 },
  side: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
  },
  back: { backgroundColor: colors.surface, justifyContent: 'flex-start', paddingTop: 8, gap: 6 },
  face: { backgroundColor: colors.raised, justifyContent: 'center', gap: 2 },
  backName: { fontFamily: fonts.display, fontSize: 14, color: colors.ink, paddingHorizontal: 6 },
  question: { fontFamily: fonts.displayBold, fontSize: 32, lineHeight: 36 },
  number: { fontFamily: fonts.displayBold, fontSize: 40, lineHeight: 44 },
  faceName: { fontFamily: fonts.display, fontSize: 13, color: colors.ink, paddingHorizontal: 6 },
  belongsIn: {
    position: 'absolute',
    right: 7,
    bottom: 4,
    fontFamily: fonts.displayBold,
    fontSize: 13,
    color: colors.red,
  },
  wrongMark: { position: 'absolute', top: 4, left: 8, fontFamily: fonts.displayBold, fontSize: 16, color: colors.red },
});
