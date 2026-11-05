import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { promptsById } from '../../content/deck';
import { captain, currentDealPlayer, type PhoneGame } from '../../engine/round';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts, glow } from '../../theme';
import { useHaptic } from '../haptics';
import { ScaleBar } from '../ScaleBar';
import { playSound } from '../sounds';

/**
 * Pass-the-phone screen. Tap the circle to show the number, tap again to hide it.
 * Remounted for every player (see the `key` in the game screen), so it always
 * starts hidden for the next person.
 */
export function DealView({ game, header }: { game: PhoneGame; header: ReactNode }) {
  const [shown, setShown] = useState(false);
  const [seen, setSeen] = useState(false);
  const dealNext = usePhoneGame((s) => s.dealNext);
  const haptic = useHaptic();

  const player = currentDealPlayer(game);
  if (!player) return null;
  const number = game.numbers[player.id];
  const isCaptain = captain(game).id === player.id;
  const last = game.dealt + 1 >= game.players.length;
  const prompt = game.promptId ? promptsById.get(game.promptId) : undefined;

  return (
    <View style={styles.wrap}>
      <View style={styles.left}>
        {header}
        <Text style={styles.small}>
          Round {game.round} · Player {game.dealt + 1} of {game.players.length}
          {isCaptain ? ' · captain' : ''}
        </Text>
        {prompt && (
          <>
            <Text style={styles.prompt} numberOfLines={2}>
              {prompt.text}
            </Text>
            {/* What 1 and 10 mean for this prompt, so the number makes sense right away. */}
            <View style={styles.scale}>
              <ScaleBar low={prompt.low} high={prompt.high} />
            </View>
          </>
        )}
        <Text style={styles.pass}>Pass the phone to</Text>
        <Text style={[styles.name, { color: player.color, textShadowColor: `${player.color}99` }]} numberOfLines={1}>
          {player.name}
        </Text>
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
          accessibilityLabel={shown ? `Your number is ${number}. Tap to hide` : 'Tap to see your number'}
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
              <Text style={styles.holdText}>Tap to see</Text>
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
            {last ? 'Got it · to the board' : 'Got it, next player'}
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
  prompt: {
    alignSelf: 'flex-start',
    maxWidth: 380,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.card,
    fontFamily: fonts.display,
    fontSize: 14,
    lineHeight: 18,
    color: colors.cardInk,
  },
  name: {
    fontFamily: fonts.displayBold,
    fontSize: 56,
    lineHeight: 62,
    textShadowRadius: 24,
    textShadowOffset: { width: 0, height: 0 },
  },
  scale: { maxWidth: 420, marginBottom: 4 },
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
