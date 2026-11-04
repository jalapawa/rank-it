import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { HomeIcon } from '../components/icons';
import { PromptCard } from '../components/PromptCard';
import { ScaleBar } from '../components/ScaleBar';
import { IconButton, Screen } from '../components/ui';
import { promptsById } from '../content/deck';
import type { PromptKind } from '../engine/types';
import { useCardMode } from '../store/cardMode';
import { useSettings } from '../store/settings';
import { colors, fonts, spiceNames } from '../theme';
import { playSound } from '../components/sounds';

const KIND_LABEL: Record<PromptKind, string> = { talk: 'Talk', act: 'Act', finish: 'Finish the sentence' };

export default function CardMode() {
  const spice = useSettings((s) => s.spice);
  const includeActing = useSettings((s) => s.includeActing);
  const haptics = useSettings((s) => s.haptics);
  const game = useCardMode((s) => s.game);
  const start = useCardMode((s) => s.start);
  const next = useCardMode((s) => s.next);

  // A fresh shuffle whenever this screen opens or the filter changes.
  useEffect(() => {
    start({ maxSpice: spice, includeActing });
  }, [spice, includeActing, start]);

  const prompt = promptsById.get(game.order[game.position] ?? '');

  // -1 = waiting off to the right, 0 = centred, 1 = leaving to the left
  const slide = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);

  const goNext = () => {
    if (busy.current || !prompt) return;
    busy.current = true;
    if (haptics) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(slide, { toValue: 1, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(
      () => {
        next();
        playSound('flip');
        slide.setValue(-1);
        Animated.timing(slide, {
          toValue: 0,
          duration: 200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start(() => {
          busy.current = false;
        });
      },
    );
  };

  const translateX = slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [80, 0, -80] });
  const opacity = slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] });

  return (
    <Screen style={styles.screen}>
      <View style={styles.topBar}>
        <IconButton label="Home" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <HomeIcon color={colors.muted} />
        </IconButton>
        <Text style={styles.counter}>{game.order.length ? `${game.position + 1} / ${game.order.length}` : ''}</Text>
        <View style={styles.chip}>
          <Text style={styles.chipText}>
            {prompt ? `${KIND_LABEL[prompt.kind]} · ${spiceNames[prompt.spice - 1]}` : '—'}
          </Text>
        </View>
      </View>

      <Pressable style={styles.stage} onPress={goNext} accessibilityRole="button" accessibilityLabel="Next prompt">
        {prompt ? (
          <Animated.View style={[styles.cardWrap, { opacity, transform: [{ translateX }] }]}>
            <PromptCard text={prompt.text} />
            <ScaleBar low={prompt.low} high={prompt.high} />
          </Animated.View>
        ) : (
          <Text style={styles.empty}>No prompts match. Raise the spice or turn acting prompts back on.</Text>
        )}
      </Pressable>

      <Text style={styles.hint}>Tap anywhere for the next prompt</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 8 },
  topBar: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, letterSpacing: 0.5 },
  chip: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  chipText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardWrap: { width: '100%', maxWidth: 640, alignItems: 'center', gap: 20 },
  empty: { fontFamily: fonts.display, fontSize: 18, color: colors.muted, textAlign: 'center', maxWidth: 420 },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center' },
});
