import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { captain, currentDealPlayer, type PhoneGame } from '../../engine/round';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts, glow } from '../../theme';
import { useHaptic } from '../haptics';

/**
 * Pass-the-phone screen. Remounted for every player (see the `key` in the
 * game screen), so "holding" and "has seen" reset each time.
 */
export function DealView({ game, header }: { game: PhoneGame; header: ReactNode }) {
  const [holding, setHolding] = useState(false);
  const [seen, setSeen] = useState(false);
  const dealNext = usePhoneGame((s) => s.dealNext);
  const haptic = useHaptic();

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
          Round {game.round} · Player {game.dealt + 1} of {game.players.length}
          {isCaptain ? ' · captain' : ''}
        </Text>
        <Text style={styles.pass}>Pass the phone to</Text>
        <Text style={[styles.name, { color: player.color, textShadowColor: `${player.color}99` }]} numberOfLines={1}>
          {player.name}
        </Text>
        <Text style={styles.note}>Everyone else, look away. Hold the circle to see your number; let go and it hides.</Text>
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
          onPressIn={() => {
            haptic('impact');
            setHolding(true);
            setSeen(true);
          }}
          onPressOut={() => setHolding(false)}
          accessibilityRole="button"
          accessibilityLabel="Hold to see your number"
          style={[styles.hold, { borderColor: player.color, boxShadow: `${glow(player.color, 40, '73')}` }]}
        >
          {holding ? (
            <Text style={[styles.number, { color: player.color, textShadowColor: player.color }]}>{number}</Text>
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
              <Text style={styles.holdText}>Hold to see</Text>
            </>
          )}
        </Pressable>
        <Pressable
          disabled={!seen}
          onPress={() => {
            setHolding(false);
            dealNext();
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !seen }}
          style={({ pressed }) => [styles.next, !seen && styles.nextDisabled, pressed && { opacity: 0.8 }]}
        >
          <Text style={[styles.nextText, !seen && { color: colors.muted }]}>
            {last ? 'Got it · pick the prompt' : 'Got it, next player'}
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
  name: {
    fontFamily: fonts.displayBold,
    fontSize: 64,
    lineHeight: 70,
    textShadowRadius: 24,
    textShadowOffset: { width: 0, height: 0 },
  },
  note: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, maxWidth: 320 },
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
  number: {
    fontFamily: fonts.displayBold,
    fontSize: 104,
    lineHeight: 112,
    textShadowRadius: 26,
    textShadowOffset: { width: 0, height: 0 },
  },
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
