import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { RosterEditor } from '../../components/RosterEditor';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../engine/deal';
import { usePhoneGame } from '../../store/phoneGame';
import { usePlayers } from '../../store/players';
import { useSettings } from '../../store/settings';
import { colors, fonts, glow } from '../../theme';

/** Before a game: set up who's playing and in which seat order. */
export default function Players() {
  const roster = usePlayers((s) => s.roster);
  const spice = useSettings((s) => s.spice);
  const includeActing = useSettings((s) => s.includeActing);
  const start = usePhoneGame((s) => s.start);
  const canStart = roster.length >= MIN_PLAYERS;

  return (
    <RosterEditor
      title="Who's playing?"
      subtitle={`${MIN_PLAYERS} to ${MAX_PLAYERS} players, in seating order. The captain role goes round the table, starting with seat 1.`}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      badge={(_, seat) => (seat === 0 ? 'Captain' : null)}
      footer={
        <Pressable
          disabled={!canStart}
          onPress={() => {
            start(roster, { maxSpice: spice, includeActing });
            router.push('/play/game');
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canStart }}
          style={({ pressed }) => [styles.start, !canStart && styles.startDisabled, pressed && { opacity: 0.85 }]}
        >
          <Text style={[styles.startText, !canStart && { color: colors.muted }]}>
            {canStart ? 'Deal the numbers' : `Add ${MIN_PLAYERS - roster.length} more`}
          </Text>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  start: {
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: glow(colors.pink, 30, '80'),
  },
  startDisabled: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.line, boxShadow: 'none' },
  startText: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
});
