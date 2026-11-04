import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BackIcon } from '../../components/icons';
import { IconButton, Screen } from '../../components/ui';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../engine/deal';
import { usePhoneGame } from '../../store/phoneGame';
import { usePlayers } from '../../store/players';
import { useSettings } from '../../store/settings';
import { colors, fonts, glow } from '../../theme';

export default function Players() {
  const roster = usePlayers((s) => s.roster);
  const add = usePlayers((s) => s.add);
  const remove = usePlayers((s) => s.remove);
  const spice = useSettings((s) => s.spice);
  const includeActing = useSettings((s) => s.includeActing);
  const start = usePhoneGame((s) => s.start);
  const [name, setName] = useState('');

  const full = roster.length >= MAX_PLAYERS;
  const canStart = roster.length >= MIN_PLAYERS;

  const submit = () => {
    add(name);
    setName('');
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.left}>
        <View style={styles.titleRow}>
          <IconButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <BackIcon color={colors.muted} />
          </IconButton>
          <Text style={styles.title}>Who's playing?</Text>
        </View>
        <Text style={styles.sub}>
          {MIN_PLAYERS} to {MAX_PLAYERS} players. Each round's captain picks the prompt, plays along, and ranks everyone.
        </Text>

        <Text style={styles.label} nativeID="addPlayerLabel">
          Add a player
        </Text>
        <View style={styles.inputRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={submit}
            placeholder={full ? 'Table is full' : 'Name'}
            placeholderTextColor={colors.muted}
            editable={!full}
            maxLength={14}
            returnKeyType="done"
            submitBehavior="submit"
            disableFullscreenUI // landscape keyboards otherwise take over the whole screen
            accessibilityLabelledBy="addPlayerLabel"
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
        </View>

        <View style={{ flex: 1 }} />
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
      </View>

      <View style={styles.right}>
        <View style={styles.countRow}>
          <Text style={styles.label}>
            {roster.length} {roster.length === 1 ? 'player' : 'players'}
          </Text>
          {roster.length > 0 && <Text style={styles.hint}>Remembered for next time</Text>}
        </View>
        <ScrollView contentContainerStyle={styles.grid}>
          {roster.map((p, i) => (
            <View key={p.id} style={styles.chip}>
              <View style={[styles.dot, { backgroundColor: p.color, boxShadow: glow(p.color, 10, 'CC') }]} />
              <Text style={styles.chipName} numberOfLines={1}>
                {p.name}
              </Text>
              {i === 0 && <Text style={styles.captain}>Captain</Text>}
              <Pressable
                onPress={() => remove(p.id)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${p.name}`}
                hitSlop={6}
                style={styles.remove}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path d="M6 6l12 12M18 6L6 18" stroke={colors.muted} strokeWidth={2.2} strokeLinecap="round" />
                </Svg>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flexDirection: 'row', gap: 36 },
  left: { width: 300, gap: 10 },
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
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
