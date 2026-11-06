import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MAX_PLAYERS } from '../engine/deal';
import type { Player } from '../engine/round';
import { useT } from '../i18n';
import { usePlayers } from '../store/players';
import { colors, fonts, glow } from '../theme';
import { BackIcon } from './icons';
import { IconButton, Screen } from './ui';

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

interface Props {
  title: string;
  subtitle: string;
  onBack: () => void;
  /** The main button under the input (Deal the numbers / Back to game). */
  footer: ReactNode;
  /** Optional small label on a player's chip, e.g. "Captain". */
  badge?: (player: Player, seat: number) => string | null;
}

/**
 * Add, remove and reorder players. Used before a game and mid-game.
 * Reordering is tap-to-move: tap a player, then tap the seat they should take.
 */
export function RosterEditor({ title, subtitle, onBack, footer, badge }: Props) {
  const t = useT();
  const roster = usePlayers((s) => s.roster);
  const add = usePlayers((s) => s.add);
  const remove = usePlayers((s) => s.remove);
  const move = usePlayers((s) => s.move);
  const [name, setName] = useState('');
  const [moving, setMoving] = useState<string | null>(null);
  // In landscape the keyboard covers most of the screen, so while it's open
  // the page switches to a slim layout that fits in the strip above it.
  const typing = useKeyboardOpen();

  const full = roster.length >= MAX_PLAYERS;
  const movingPlayer = roster.find((p) => p.id === moving);

  const submit = () => {
    add(name);
    setName('');
  };

  const tapChip = (player: Player, seat: number) => {
    if (!moving) setMoving(player.id);
    else if (moving === player.id) setMoving(null);
    else {
      move(moving, seat);
      setMoving(null);
    }
  };

  // Every child keeps its position whether typing or not ({cond && …} leaves a
  // placeholder), so React keeps the same TextInput and the keyboard stays open.
  return (
    <Screen style={typing ? styles.screenTyping : styles.screen}>
      <View style={typing ? styles.leftTyping : styles.left}>
        {!typing && (
          <View style={styles.titleRow}>
            <IconButton label={t.common.back} onPress={onBack}>
              <BackIcon color={colors.muted} />
            </IconButton>
            <Text style={styles.title}>{title}</Text>
          </View>
        )}
        {!typing && <Text style={styles.sub}>{subtitle}</Text>}
        {!typing && (
          <Text style={styles.label} nativeID="addPlayerLabel">
            {t.roster.addPlayer}
          </Text>
        )}

        <View style={styles.inputRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            onSubmitEditing={submit}
            placeholder={full ? t.roster.tableFull : t.roster.namePlaceholder}
            placeholderTextColor={colors.muted}
            editable={!full}
            maxLength={14}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit" // Enter adds the name and keeps the keyboard open for the next one
            disableFullscreenUI
            accessibilityLabelledBy="addPlayerLabel"
            accessibilityLabel={t.roster.playerName}
            style={styles.input}
          />
          <Pressable
            onPress={submit}
            disabled={full || !name.trim()}
            accessibilityRole="button"
            accessibilityLabel={t.roster.addPlayerA11y}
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
              <Text style={styles.doneText}>{t.roster.done}</Text>
            </Pressable>
          )}
        </View>

        {typing && (
          <View style={styles.strip}>
            <Text style={styles.stripCount}>
              {roster.length}/{MAX_PLAYERS}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripChips}>
              {roster.map((p, i) => (
                <PlayerChip key={p.id} player={p} seat={i} onRemove={() => remove(p.id)} compact />
              ))}
            </ScrollView>
          </View>
        )}

        {!typing && <View style={{ flex: 1 }} />}
        {!typing && footer}
      </View>

      {!typing && (
        <View style={styles.right}>
          <View style={styles.countRow}>
            <Text style={styles.label}>
              {t.common.players(roster.length)}
            </Text>
            {roster.length > 1 && (
              <Text style={[styles.hint, movingPlayer && { color: colors.electric }]} numberOfLines={1}>
                {movingPlayer ? t.roster.tapSeatFor(movingPlayer.name) : t.roster.tapToMove}
              </Text>
            )}
          </View>
          <ScrollView contentContainerStyle={styles.grid}>
            {roster.map((p, i) => (
              <PlayerChip
                key={p.id}
                player={p}
                seat={i}
                badge={badge?.(p, i) ?? null}
                state={moving === p.id ? 'moving' : moving ? 'target' : 'idle'}
                onPress={() => tapChip(p, i)}
                onRemove={() => {
                  if (moving === p.id) setMoving(null);
                  remove(p.id);
                }}
              />
            ))}
          </ScrollView>
        </View>
      )}
    </Screen>
  );
}

function PlayerChip(props: {
  player: Player;
  seat: number;
  onRemove: () => void;
  onPress?: () => void;
  badge?: string | null;
  state?: 'idle' | 'moving' | 'target';
  compact?: boolean;
}) {
  const { player, compact, state = 'idle' } = props;
  const t = useT();
  const body = (
    <>
      <Text style={styles.seat}>{props.seat + 1}</Text>
      <View style={[styles.dot, { backgroundColor: player.color, boxShadow: glow(player.color, 10, 'CC') }]} />
      <Text style={[styles.chipName, compact && { flex: 0, fontSize: 15 }]} numberOfLines={1}>
        {player.name}
      </Text>
      {props.badge && <Text style={styles.badge}>{props.badge}</Text>}
      <Pressable
        onPress={props.onRemove}
        accessibilityRole="button"
        accessibilityLabel={t.roster.remove(player.name)}
        hitSlop={6}
        style={styles.remove}
      >
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Path d="M6 6l12 12M18 6L6 18" stroke={colors.muted} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      </Pressable>
    </>
  );
  if (!props.onPress) return <View style={compact ? styles.chipCompact : styles.chip}>{body}</View>;
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={
        state === 'target' ? t.roster.seatTarget(props.seat + 1) : t.roster.seatA11y(player.name, props.seat + 1)
      }
      style={({ pressed }) => [
        styles.chip,
        state === 'moving' && styles.chipMoving,
        state === 'target' && styles.chipTarget,
        pressed && { opacity: 0.8 },
      ]}
    >
      {body}
    </Pressable>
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
  right: { flex: 1, gap: 10 },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  hint: { flexShrink: 1, fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 },
  chip: {
    width: '48.5%',
    height: 46,
    paddingLeft: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  chipMoving: { borderWidth: 2, borderColor: colors.electric, boxShadow: glow(colors.electric, 14, '73') },
  chipTarget: { borderStyle: 'dashed', borderColor: colors.electric },
  chipCompact: {
    height: 40,
    paddingLeft: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  seat: { width: 16, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted },
  dot: { width: 12, height: 12, borderRadius: 6 },
  chipName: { flex: 1, fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  badge: {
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
