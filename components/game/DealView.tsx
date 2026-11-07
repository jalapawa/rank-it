import { useState, type ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { roundPrompt } from '../../content/deck';
import { captain, currentDealPlayer, type PhoneGame } from '../../engine/round';
import { useT } from '../../i18n';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts, glow, scaleGradient, scaleStops } from '../../theme';
import { useHaptic } from '../haptics';
import { useScale } from '../useScale';
import { playSound } from '../sounds';

/**
 * Pass-the-phone screen. Tap the circle to show the number, tap again to hide it.
 * Remounted for every player (see the `key` in the game screen), so it always
 * starts hidden for the next person.
 */
export function DealView({ game, header }: { game: PhoneGame; header: ReactNode }) {
  const t = useT();
  const [shown, setShown] = useState(false);
  const [seen, setSeen] = useState(false);
  const dealNext = usePhoneGame((s) => s.dealNext);
  const haptic = useHaptic();
  const prompt = roundPrompt(game);
  const scale = useScale(prompt); // hooks go before the early return below

  const player = currentDealPlayer(game);
  if (!player) return null;
  const number = game.numbers[player.id];
  const isCaptain = captain(game).id === player.id;
  const last = game.dealt + 1 >= game.players.length;

  return (
    <View style={styles.wrap}>
      <View style={styles.left}>
        {header}
        <Text style={styles.small}>
          {t.deal.progress(game.round, game.dealt + 1, game.players.length)}
          {isCaptain ? ` · ${t.common.captain}` : ''}
        </Text>
        {prompt && (
          // The prompt card, with what 1 and 10 mean along its bottom edge.
          <View style={styles.promptCard}>
            <Text style={styles.prompt} numberOfLines={2}>
              {prompt.text}
            </Text>
            <View style={styles.scale}>
              <Text style={styles.scaleNum}>1</Text>
              <Text style={[styles.scaleLabel, { color: colors.onCardLow }]} numberOfLines={1}>
                {scale.low}
              </Text>
              <LinearGradient
                colors={scaleGradient}
                locations={scaleStops}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.scaleBar}
              />
              <Text style={[styles.scaleLabel, { color: colors.onCardHigh, textAlign: 'right' }]} numberOfLines={1}>
                {scale.high}
              </Text>
              <Text style={styles.scaleNum}>10</Text>
            </View>
          </View>
        )}
        <Text style={styles.pass}>{t.deal.passTo}</Text>
        <Text style={[styles.name, { color: player.color, textShadowColor: `${player.color}99` }]} numberOfLines={1}>
          {player.name}
        </Text>
        <Text style={styles.note}>{t.deal.note}</Text>
        <View style={styles.dashes}>
          {game.dealOrder.map((id, i) => (
            <View
              key={id}
              style={[
                styles.dash,
                { backgroundColor: i < game.dealt ? colors.ice : i === game.dealt ? player.color : colors.line },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.right}>
        <Pressable
          onPress={() => {
            haptic('impact');
            setShown(!shown);
            setSeen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={shown ? t.deal.numberA11y(number) : t.deal.seeA11y}
          style={[styles.hold, { borderColor: player.color, boxShadow: glow(player.color, 28, '59') }]}
        >
          {shown ? (
            <Text style={[styles.number, { color: player.color }]}>{number}</Text>
          ) : (
            <>
              <Svg width={54} height={54} viewBox="0 0 24 24">
                <Path
                  d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
                  stroke={player.color}
                  strokeWidth={1.6}
                  fill="none"
                  strokeLinejoin="round"
                />
                <Circle cx={12} cy={12} r={3} stroke={player.color} strokeWidth={1.6} fill="none" />
              </Svg>
              <Text style={styles.holdText}>{t.deal.tapToSee}</Text>
            </>
          )}
        </Pressable>
        <Pressable
          disabled={!seen}
          onPress={() => {
            setShown(false); // hide before the phone moves on
            playSound('tap');
            dealNext();
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !seen }}
          style={({ pressed }) => [styles.next, !seen && styles.nextDisabled, pressed && { opacity: 0.8 }]}
        >
          <Text style={[styles.nextText, !seen && { color: colors.muted }]}>
            {last ? t.deal.toBoard : t.deal.nextPlayer}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 40 },
  left: { flex: 1, gap: 8 },
  small: { fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 0.6, color: colors.muted, textTransform: 'uppercase' },
  pass: { fontFamily: fonts.body, fontSize: 18, color: colors.muted },
  // This round's prompt, so everyone knows what their number means.
  promptCard: {
    alignSelf: 'flex-start',
    width: 400,
    maxWidth: '100%',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 9,
    borderRadius: 14,
    backgroundColor: colors.card,
    gap: 7,
  },
  prompt: { fontFamily: fonts.display, fontSize: 15, lineHeight: 19, color: colors.cardInk },
  scale: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scaleNum: { fontFamily: fonts.displayBold, fontSize: 11, color: colors.cardInk, opacity: 0.6 },
  scaleLabel: {
    maxWidth: '34%',
    fontFamily: fonts.displayBold,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  scaleBar: { flex: 1, height: 5, borderRadius: 3 },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted, maxWidth: 400 },
  name: {
    fontFamily: fonts.displayBold,
    fontSize: 56,
    lineHeight: 74, // room for descenders (j, g, y) and the glow
    marginVertical: -4,
    textShadowRadius: 24,
    textShadowOffset: { width: 0, height: 0 },
  },
  dashes: { flexDirection: 'row', gap: 8, marginTop: 6 },
  dash: { width: 22, height: 6, borderRadius: 3 },
  right: { width: 280, alignItems: 'center', gap: 20 },
  hold: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  holdText: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  number: { fontFamily: fonts.displayBold, fontSize: 104, lineHeight: 112 },
  next: {
    height: 50,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  nextDisabled: { opacity: 0.5 },
  nextText: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
});
