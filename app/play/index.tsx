import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BackIcon } from '../../components/icons';
import { IconButton, Screen } from '../../components/ui';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../engine/deal';
import type { Player } from '../../engine/round';
import { usePhoneGame } from '../../store/phoneGame';
import { usePlayers } from '../../store/players';
import { useSettings } from '../../store/settings';
import { colors, fonts, glow } from '../../theme';

/** True while the on-screen keyboard is open. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

export default function Players() {
  const roster = usePlayers((s) => s.roster);
  const add = usePlayers((s) => s.add);
  const remove = usePlayers((s) => s.remove);
  const spice = useSettings((s) => s.spice);
  const includeActing = useSettings((s) => s.includeActing);
  const start = usePhoneGame((s) => s.start);
  const [name, setName] = useState('');
  // In landscape the keyboard covers most of the screen, so while it's open
  // the page switches to a slim layout that fits in the strip above it.
  const typing = useKeyboardOpen();

  const full = roster.length >= MAX_PLAYERS;
  const canStart = roster.length >= MIN_PLAYERS;

  const submit = () => {
    add(name);
    setName('');
  };

  // Every child keeps its position whether typing or not ({cond && …} leaves a
  // placeholder), so React keeps the same TextInput and the keyboard stays open.
  return (
    <Screen style={typing ? styles.screenTyping : styles.screen}>
      <View style={typing ? styles.leftTyping : styles.left}>
        {!typing && (
          <View style={styles.titleRow}>
            <IconButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
              <BackIcon color={colors.muted} />
            </IconButton>
            <Text style={styles.title}>Who's playing?</Text>
          </View>
        )}
        {!typing && (
          <Text style={styles.sub}>
            {MIN_PLAYERS} to {MAX_PLAYERS} players. Each round's captain picks the prompt, plays along, and ranks
            everyone.
          </Text>
        )}
        {!typing && (
          <Text style={styles.label} nativeID="addPlayerLabel">
            Add a player
          </Text>
        )}

        <View style={styles.inputRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={submit}
            placeholder={full ? 'Table is full' : 'Name, then Enter'}
            placeholderTextColor={colors.muted}
            editable={!full}
            maxLength={14}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit" // Enter adds the name and keeps the keyboard open for the next one
            disableFullscreenUI
            accessibilityLabelledBy="addPlayerLabel"
            accessibilityLabel="Player name"
            style={styles.input}
          />
          <Pressable
            onPress={submit}
            disabled={full || !name.trim()}
            accessibilityRole="button"
            accessibilityLabel="Add player"
            style={({ pressed }) => [styles.addButton, (full || !name.trim()) && { opacity: 0.4 }, pressed && { opacity: 0.7 }]}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path d="M12 5v14M5 12h14" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </Pressable>
          {typing && (
            <Pressable
              onPress={() => Keyboard.dismiss()}
              accessibilityRole="button"
              style={({ pressed }) => [styles.done, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          )}
        </View>

        {typing && (
          <View style={styles.strip}>
            <Text style={styles.stripCount}>
              {roster.length}/{MAX_PLAYERS}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripChips}>
              {roster.map((p) => (
                <PlayerChip key={p.id} player={p} onRemove={() => remove(p.id)} compact />
              ))}
            </ScrollView>
          </View>
        )}

        {!typing && <View style={{ flex: 1 }} />}
        {!typing && (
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
        )}
      </View>

      {!typing && (
        <View style={styles.right}>
          <View style={styles.countRow}>
            <Text style={styles.label}>
              {roster.length} {roster.length === 1 ? 'player' : 'players'}
            </Text>
            {roster.length > 0 && <Text style={styles.hint}>Remembered for next time</Text>}
          </View>
          <ScrollView contentContainerStyle={styles.grid}>
            {roster.map((p, i) => (
              <PlayerChip key={p.id} player={p} onRemove={() => remove(p.id)} captain={i === 0} />
            ))}
          </ScrollView>
        </View>
      )}
    </Screen>
  );
}

function PlayerChip(props: { player: Player; onRemove: () => void; captain?: boolean; compact?: boolean }) {
  const { player, compact } = props;
  return (
    <View style={compact ? styles.chipCompact : styles.chip}>
      <View style={[styles.dot, { backgroundColor: player.color, boxShadow: glow(player.color, 10, 'CC') }]} />
      <Text style={[styles.chipName, compact && { flex: 0, fontSize: 15 }]} numberOfLines={1}>
        {player.name}
      </Text>
      {props.captain && <Text style={styles.captain}>Captain</Text>}
      <Pressable
        onPress={props.onRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${player.name}`}
        hitSlop={6}
        style={styles.remove}
      >
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Path d="M6 6l12 12M18 6L6 18" stroke={colors.muted} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flexDirection: 'row', gap: 36 },
  screenTyping: { flexDirection: 'column', paddingTop: 10 },
  left: { width: 300, gap: 10 },
  leftTyping: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.6,
    color: colors.muted,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  inputRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.electric,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontFamily: fonts.body,
    fontSize: 16,
    boxShadow: glow(colors.electric, 16, '59'),
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.electric,
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  doneText: { fontFamily: fonts.display, fontSize: 16, color: colors.ink },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 44 },
  stripCount: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  stripChips: { gap: 8, alignItems: 'center' },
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
  right: { flex: 1, gap: 10 },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 },
  chip: {
    width: '48.5%',
    height: 46,
    paddingLeft: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chipCompact: {
    height: 40,
    paddingLeft: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  chipName: { flex: 1, fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  captain: {
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    color: colors.gold,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 9,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  remove: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
