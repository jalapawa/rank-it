import { useEffect } from 'react';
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
  slots: Rect[];
  /** Shared with the slot outlines so the slot under a dragged card can light up. */
  hoverSlot: SharedValue<number>;
  /** Returns true if the drop changed the board. */
  onDrop: (playerId: string, cx: number, cy: number) => boolean;
  onPress?: () => void;
}

/**
 * One player's card on the ranking board.
 * The drag runs on the UI thread: the gesture writes x/y directly into shared
 * values, and JavaScript only hears about it once, on release.
 */
export function BoardCard(props: Props) {
  const { player, size, home, slots, hoverSlot } = props;
  const { w, h } = size;

  const homeX = useSharedValue(home.cx - w / 2);
  const homeY = useSharedValue(home.cy - h / 2);
  const homeScale = useSharedValue(home.scale);
  const x = useSharedValue(home.cx - w / 2);
  const y = useSharedValue(home.cy - h / 2);
  const scale = useSharedValue(home.scale);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const lifted = useSharedValue(0);
  const flip = useSharedValue(props.faceUp ? 1 : 0);

  // When the game state gives this card a new home, glide there.
  useEffect(() => {
    homeX.value = home.cx - w / 2;
    homeY.value = home.cy - h / 2;
    homeScale.value = home.scale;
    if (!lifted.value) {
      x.value = withSpring(homeX.value, SPRING);
      y.value = withSpring(homeY.value, SPRING);
      scale.value = withSpring(homeScale.value, SPRING);
    }
  }, [home.cx, home.cy, home.scale, w, h]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    flip.value = withTiming(props.faceUp ? 1 : 0, { duration: 420 });
  }, [props.faceUp]); // eslint-disable-line react-hooks/exhaustive-deps

  const settle = () => {
    x.value = withSpring(homeX.value, SPRING);
    y.value = withSpring(homeY.value, SPRING);
    scale.value = withSpring(homeScale.value, SPRING);
  };

  // Runs on the JS thread after release: ask the game whether the drop counts.
  const handleDrop = (cx: number, cy: number) => {
    const changed = props.onDrop(player.id, cx, cy);
    if (!changed) settle(); // nothing changed: fly back home
  };

  const pan = usePanGesture({
    enabled: props.draggable,
    onActivate: () => {
      'worklet';
      startX.value = x.value;
      startY.value = y.value;
      lifted.value = 1;
      scale.value = withSpring(1.08, SPRING);
    },
    onUpdate: (e) => {
      'worklet';
      x.value = startX.value + e.translationX;
      y.value = startY.value + e.translationY;
      hoverSlot.value = slotAt(slots, x.value + w / 2, y.value + h / 2);
    },
    onDeactivate: () => {
      'worklet';
      lifted.value = 0;
      hoverSlot.value = -1;
      scheduleOnRN(handleDrop, x.value + w / 2, y.value + h / 2);
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    zIndex: lifted.value ? 100 : 1,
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
      <Animated.View style={[styles.card, { width: w, height: h }, cardStyle]}>
        <Animated.View
          style={[
            styles.side,
            styles.back,
            { borderColor: player.color, boxShadow: glow(player.color, 14, '55') },
            backStyle,
          ]}
        >
          <Text style={styles.backName} numberOfLines={1}>
            {player.name}
          </Text>
          <Text style={[styles.question, { color: player.color }]}>?</Text>
        </Animated.View>
        <Animated.View
          style={[styles.side, styles.face, { borderColor: numberColor, boxShadow: glow(numberColor, 16, '88') }, faceStyle]}
        >
          <Text style={[styles.number, { color: numberColor }]}>{props.number}</Text>
          <Text style={styles.faceName} numberOfLines={1}>
            {player.name}
          </Text>
        </Animated.View>
        {props.onPress && (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={props.onPress}
            accessibilityRole="button"
            accessibilityLabel={props.faceUp ? `${player.name}, number ${props.number}` : `Reveal ${player.name}`}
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
});
