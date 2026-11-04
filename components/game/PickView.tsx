import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { promptsById } from '../../content/deck';
import { captain, type PhoneGame } from '../../engine/round';
import type { PromptKind } from '../../engine/types';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts, glow, scaleGradient, scaleStops, spiceColors, spiceNames } from '../../theme';
import { useHaptic } from '../haptics';

const KIND: Record<PromptKind, string> = { talk: 'Talk', act: 'Act', finish: 'Finish' };
const SPRING = { damping: 20, stiffness: 200 };
/** How far left (in points) a swipe must go, or how fast, to count. */
const SWIPE_DISTANCE = 120;
const SWIPE_SPEED = 700;

/**
 * The captain chooses one of up to 4 prompts.
 * Hidden extra: swipe the row right-to-left to discard all 4 and get 4 new ones.
 */
export function PickView({ game, header }: { game: PhoneGame; header: ReactNode }) {
  const pick = usePhoneGame((s) => s.pick);
  const redraw = usePhoneGame((s) => s.redraw);
  const haptic = useHaptic();
  const lead = captain(game);
  const prompts = game.choices.map((id) => promptsById.get(id)).filter((p) => p !== undefined);

  // How far the row is pushed sideways. 0 = in place, -width = gone off the left.
  const offset = useSharedValue(0);
  const rowWidth = useSharedValue(800); // for the UI thread
  const widthRef = useRef(800); // the same number for JavaScript
  const lastX = useSharedValue(0);
  const lastVX = useSharedValue(0);

  // Runs on the JS thread once the old row has left the screen.
  const bringNew = useCallback(() => {
    haptic('select');
    redraw();
    // Jump to just off the right edge (where the new prompts appear), then slide in.
    offset.value = withSequence(withTiming(widthRef.current, { duration: 0 }), withSpring(0, SPRING));
  }, [haptic, redraw]); // eslint-disable-line react-hooks/exhaustive-deps

  const swipe = usePanGesture({
    activeOffsetX: [-24, 100000], // only a leftward drag starts it, so taps still pick
    failOffsetY: [-30, 30], // a mostly vertical drag isn't a swipe
    onUpdate: (e) => {
      'worklet';
      lastX.value = e.translationX;
      lastVX.value = e.velocityX;
      offset.value = Math.min(0, e.translationX);
    },
    onDeactivate: () => {
      'worklet';
      if (lastX.value < -SWIPE_DISTANCE || lastVX.value < -SWIPE_SPEED) {
        offset.value = withTiming(-rowWidth.value, { duration: 180 }, (finished) => {
          if (finished) scheduleOnRN(bringNew);
        });
      } else {
        offset.value = withSpring(0, SPRING); // not far enough: snap back
      }
    },
  });

  const rowStyle = useAnimatedStyle(() => {
    const w = rowWidth.value || 1;
    return {
      opacity: 1 - Math.min(1, (Math.abs(offset.value) / w) * 1.4),
      transform: [{ translateX: offset.value }],
    };
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        {header}
        <Text style={styles.title} numberOfLines={1}>
          <Text style={{ color: lead.color }}>{lead.name}</Text>, pick this round's prompt
        </Text>
        <Text style={styles.small}>Round {game.round} · captain</Text>
      </View>

      {prompts.length === 0 ? (
        <Text style={styles.empty}>No prompts match your settings. Raise the spice or turn acting prompts back on.</Text>
      ) : (
        <GestureDetector gesture={swipe}>
          <Animated.View
            style={[styles.row, rowStyle]}
            onLayout={(e) => {
              rowWidth.value = e.nativeEvent.layout.width;
              widthRef.current = e.nativeEvent.layout.width;
            }}
          >
          {prompts.map((p) => {
            const tint = spiceColors[p.spice - 1];
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  haptic('select');
                  pick(p.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={p.text}
                style={({ pressed }) => [
                  styles.card,
                  { boxShadow: `0 0 0 2px ${tint}, ${glow(tint, 22, '55')}` },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}
              >
                <View style={styles.chip}>
                  <Text style={[styles.chipText, { color: tint }]}>
                    {KIND[p.kind]} · {spiceNames[p.spice - 1]}
                  </Text>
                </View>
                <Text style={styles.text}>{p.text}</Text>
                <View style={{ gap: 5 }}>
                  <LinearGradient
                    colors={scaleGradient}
                    locations={scaleStops}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.bar}
                  />
                  <View style={styles.labels}>
                    <Text style={[styles.scaleLabel, { color: colors.onCardLow }]} numberOfLines={2}>
                      {p.low}
                    </Text>
                    <Text style={[styles.scaleLabel, { color: colors.onCardHigh, textAlign: 'right' }]} numberOfLines={2}>
                      {p.high}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
          </Animated.View>
        </GestureDetector>
      )}
      <Text style={styles.hint}>Tap one to play it. The other three go back into the deck.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  small: { fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 0.6, color: colors.muted, textTransform: 'uppercase' },
  row: { flex: 1, flexDirection: 'row', gap: 14 },
  card: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
  },
  chip: {
    alignSelf: 'flex-start',
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 11,
    backgroundColor: colors.cardInk,
    justifyContent: 'center',
  },
  chipText: { fontFamily: fonts.bodySemi, fontSize: 11 },
  text: { flex: 1, fontFamily: fonts.display, fontSize: 16, lineHeight: 20, color: colors.cardInk },
  bar: { height: 5, borderRadius: 3 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  scaleLabel: {
    flex: 1,
    fontFamily: fonts.displayBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  empty: { flex: 1, fontFamily: fonts.display, fontSize: 18, color: colors.muted, textAlign: 'center', textAlignVertical: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
