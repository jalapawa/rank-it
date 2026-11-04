import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { RosterEditor } from '../../components/RosterEditor';
import { MIN_PLAYERS } from '../../engine/deal';
import { captain, nextCaptainFor, upcomingPlayers } from '../../engine/round';
import { usePhoneGame } from '../../store/phoneGame';
import { usePlayers } from '../../store/players';
import { colors, fonts } from '../../theme';

/**
 * Mid-game: add, remove or reseat players. The current round carries on as it
 * is; the new list takes over when the next round starts.
 */
export default function EditPlayers() {
  const game = usePhoneGame((s) => s.game);
  const roster = usePlayers((s) => s.roster);
  const setRoster = usePlayers((s) => s.setRoster);

  // Start from the list the next round would use (including earlier edits).
  useEffect(() => {
    const g = usePhoneGame.getState().game;
    if (g) setRoster(upcomingPlayers(g));
  }, [setRoster]);

  // Hand the list to the game when leaving, however you leave (back arrow or Android back).
  useEffect(
    () => () => {
      const { game: g, setPlayers } = usePhoneGame.getState();
      const list = usePlayers.getState().roster;
      if (g && list.length >= MIN_PLAYERS) setPlayers(list);
    },
    [],
  );

  const enough = roster.length >= MIN_PLAYERS;
  const current = game ? captain(game) : undefined;
  const next = game ? nextCaptainFor(game, roster) : undefined;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/play/game'));

  return (
    <RosterEditor
      title="Players"
      subtitle="Changes apply from the next round. The captain role carries on from the current captain in the new order."
      onBack={back}
      badge={(p) => (p.id === next?.id ? 'Next' : p.id === current?.id ? 'Captain' : null)}
      footer={
        <Pressable
          disabled={!enough}
          onPress={back}
          accessibilityRole="button"
          accessibilityState={{ disabled: !enough }}
          style={({ pressed }) => [styles.button, !enough && styles.disabled, pressed && { opacity: 0.85 }]}
        >
          <Text style={[styles.text, !enough && { color: colors.muted }]}>
            {enough ? 'Back to the game' : `Need at least ${MIN_PLAYERS}`}
          </Text>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.electric,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { borderColor: colors.line },
  text: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
});
