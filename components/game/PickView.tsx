import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { promptsById } from '../../content/deck';
import { captain, type PhoneGame } from '../../engine/round';
import type { Prompt } from '../../engine/types';
import { useT } from '../../i18n';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts, glow, scaleGradient, scaleStops, spiceColors } from '../../theme';
import { useHaptic } from '../haptics';
import { PenIcon } from '../icons';
import { useScale } from '../useScale';
import { playSound } from '../sounds';
import { CustomPromptModal } from './CustomPromptModal';

/** How far left (in points) a swipe must go, or how fast, to count. */
const SWIPE_DISTANCE = 500;
const SWIPE_SPEED = 1500;
/** Each card starts falling a little after the one to its left. */
const STAGGER = 0.12;
const FALL_MS = 520;
const APPEAR_MS = 380;

/**
 * The captain chooses one of up to 4 prompts.
 *
 * Hidden extra: a right-to-left swipe across the cards discards all 4 and
 * deals 4 new ones. Nothing moves during the swipe itself; only once it's
 * done do the cards fall off the bottom and the new ones fade in.
 */
export function PickView({ game, header }: { game: PhoneGame; header: ReactNode }) {
  const t = useT();
  const pick = usePhoneGame((s) => s.pick);
  const redraw = usePhoneGame((s) => s.redraw);
  const pickCustom = usePhoneGame((s) => s.pickCustom);
  const [writing, setWriting] = useState(false);
  const haptic = useHaptic();
  const lead = captain(game);
  const prompts = game.choices.map((id) => promptsById.get(id)).filter((p) => p !== undefined);

  // 0 → 1 while the old cards fall; 0 → 1 while the new ones fade in.
  const fall = useSharedValue(0);
  const appear = useSharedValue(1);
  const busy = useSharedValue(0);
  const rowHeight = useSharedValue(300);
  const lastX = useSharedValue(0);
  const lastVX = useSharedValue(0);

  // JS thread, after the old cards are gone (and already hidden): deal new ones and fade them in.
  const bringNew = useCallback(() => {
    redraw();
    appear.value = withTiming(1, { duration: APPEAR_MS, easing: Easing.out(Easing.quad) }, () => {
      busy.value = 0;
    });
  }, [redraw]); // eslint-disable-line react-hooks/exhaustive-deps

  const buzz = useCallback(() => {
    haptic('select');
    playSound('swipe');
  }, [haptic]);

  const swipe = usePanGesture({
    activeOffsetX: [-24, 100000], // only a leftward drag starts it, so taps still pick
    failOffsetY: [-30, 30], // a mostly vertical drag isn't a swipe
    onActivate: () => {
      'worklet';
      lastX.value = 0;
      lastVX.value = 0;
    },
    onUpdate: (e) => {
      'worklet';
      // Only remember the swipe; the cards stay still on purpose.
      lastX.value = e.translationX;
      lastVX.value = e.velocityX;
    },
    onDeactivate: () => {
      'worklet';
      const swiped = lastX.value < -SWIPE_DISTANCE || lastVX.value < -SWIPE_SPEED;
      if (!swiped || busy.value) return;
      busy.value = 1;
      scheduleOnRN(buzz);
      fall.value = withTiming(1, { duration: FALL_MS, easing: Easing.in(Easing.quad) }, (finished) => {
        if (!finished) return;
        // Hide and reset on the UI thread before React swaps the cards,
        // so the old ones can't flash back into place for a frame.
        appear.value = 0;
        fall.value = 0;
        scheduleOnRN(bringNew);
      });
    },
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        {header}
        <Text style={styles.title} numberOfLines={1}>
          <Text style={{ color: lead.color }}>{lead.name}</Text>
          {t.pick.title}
        </Text>
        {/* Instead of the 4 cards, the captain can write their own prompt. */}
        <Pressable
          onPress={() => {
            haptic('select');
            setWriting(true);
          }}
          accessibilityRole="button"
          style={({ pressed }) => [styles.write, pressed && { opacity: 0.8 }]}
        >
          <PenIcon color={colors.ice} />
          <Text style={styles.writeText}>{t.pick.writeOwn}</Text>
        </Pressable>
      </View>

      {prompts.length === 0 ? (
        <Text style={styles.empty}>{t.pick.noPrompts}</Text>
      ) : (
        <GestureDetector gesture={swipe}>
          <View
            style={styles.row}
            onLayout={(e) => {
              rowHeight.value = e.nativeEvent.layout.height;
            }}
          >
            {prompts.map((p, i) => (
              <ChoiceCard
                key={p.id}
                prompt={p}
                index={i}
                fall={fall}
                appear={appear}
                rowHeight={rowHeight}
                onPick={() => {
                  haptic('select');
                  playSound('select');
                  pick(p.id);
                }}
              />
            ))}
          </View>
        </GestureDetector>
      )}
      <Text style={styles.hint}>{t.pick.hint}</Text>
      <CustomPromptModal
        visible={writing}
        onCancel={() => setWriting(false)}
        onPlay={(text, low, high) => {
          setWriting(false);
          haptic('select');
          playSound('select');
          pickCustom(text, low, high);
        }}
      />
    </View>
  );
}

function ChoiceCard(props: {
  prompt: Prompt;
  index: number;
  fall: SharedValue<number>;
  appear: SharedValue<number>;
  rowHeight: SharedValue<number>;
  onPick: () => void;
}) {
  const { prompt: p, index, fall, appear, rowHeight } = props;
  const t = useT();
  const scale = useScale(p);
  const tint = spiceColors[p.spice - 1];
  // Alternate the tilt so the cards tumble in different directions.
  const tilt = index % 2 === 0 ? -1 : 1;

  const style = useAnimatedStyle(() => {
    // This card's own progress, delayed by its position in the row.
    const span = 1 - STAGGER * 3;
    const f = Math.min(1, Math.max(0, (fall.value - index * STAGGER) / span));
    const a = Math.min(1, Math.max(0, (appear.value - index * 0.1) / 0.7));
    return {
      opacity: a,
      transform: [
        { translateY: f * f * (rowHeight.value + 260) },
        { rotate: `${tilt * f * 14}deg` },
        { scale: 0.92 + 0.08 * a },
      ],
    };
  });

  return (
    <Animated.View style={[styles.cardWrap, style]}>
      <Pressable
        onPress={props.onPick}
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
            {t.kindsShort[p.kind]} · {t.spice.names[p.spice - 1]}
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
              {scale.low}
            </Text>
            <Text style={[styles.scaleLabel, { color: colors.onCardHigh, textAlign: 'right' }]} numberOfLines={2}>
              {scale.high}
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { flex: 1, fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  write: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.ice,
    backgroundColor: colors.night,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  writeText: { fontFamily: fonts.display, fontSize: 15, color: colors.ink },
  row: { flex: 1, flexDirection: 'row', gap: 14 },
  cardWrap: { flex: 1 },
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
