import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { allPlaced, nextCaptain, trayPlayers, type PhoneGame } from '../../engine/round';
import type { Prompt } from '../../engine/types';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts, glow, scaleGradient, scaleStops } from '../../theme';
import { useHaptic } from '../haptics';
import { BoardCard } from './BoardCard';
import { boardLayout, inRect, slotSpot, type Rect } from './boardLayout';

/** The ranking board, used both while ranking and after lock-in for the reveal. */
export function RankBoard({ game, prompt }: { game: PhoneGame; prompt: Prompt }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const hoverSlot = useSharedValue(-1);
  const place = usePhoneGame((s) => s.place);
  const unplace = usePhoneGame((s) => s.unplace);
  const reveal = usePhoneGame((s) => s.reveal);
  const haptic = useHaptic();

  const count = game.players.length;
  const layout = useMemo(() => (size ? boardLayout(size.w, size.h, count) : null), [size, count]);
  const ranking = game.phase === 'rank';
  const tray = trayPlayers(game);

  const onDrop = (playerId: string, slot: number, cx: number, cy: number): boolean => {
    if (!layout || !ranking) return false;
    let changed = false;
    if (slot >= 0) changed = place(playerId, slot);
    else if (inRect(layout.panel, cx, cy)) changed = unplace(playerId);
    if (changed) haptic('select');
    return changed;
  };

  return (
    <View
      style={styles.board}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        // Ignore sub-pixel jitter so the layout (and every card) doesn't recompute for nothing.
        if (!size || Math.abs(size.w - width) > 1 || Math.abs(size.h - height) > 1) setSize({ w: width, h: height });
      }}
    >
      {layout && (
        <>
          <View style={[styles.panel, rectStyle(layout.panel)]} />
          <View style={[styles.panelHeader, { left: layout.panel.x + 14, top: 14, width: layout.panel.w - 28 }]}>
            {ranking ? (
              <Text style={styles.label}>{tray.length > 0 ? `To place · ${tray.length}` : 'All placed'}</Text>
            ) : (
              <Text style={styles.lockedBadge}>Locked in</Text>
            )}
          </View>

          {!ranking && (
            <View style={[styles.revealInfo, rectStyle(layout.trayArea)]}>
              <Text style={styles.revealTitle}>Tap each card to reveal</Text>
              <Text style={styles.revealCount}>
                {game.revealed.length} of {count} revealed
              </Text>
            </View>
          )}

          {layout.slots.map((rect, i) => (
            <SlotOutline key={i} index={i} rect={rect} hoverSlot={hoverSlot} />
          ))}

          <MiniScale rect={layout.scaleBar} low={prompt.low} high={prompt.high} />

          {game.players.map((player) => {
            const slot = game.slots.indexOf(player.id);
            const home = slot >= 0 ? slotSpot(layout.slots[slot]) : layout.traySpot(tray.indexOf(player), tray.length);
            const faceUp = game.revealed.includes(player.id);
            return (
              <BoardCard
                key={player.id}
                player={player}
                number={game.numbers[player.id]}
                size={layout.card}
                home={home}
                draggable={ranking}
                faceUp={faceUp}
                slots={layout.slots}
                hoverSlot={hoverSlot}
                onDrop={onDrop}
                onPress={
                  !ranking && !faceUp
                    ? () => {
                        haptic('impact');
                        reveal(player.id);
                      }
                    : undefined
                }
              />
            );
          })}
        </>
      )}
    </View>
  );
}

/** Lock in (while ranking) or Next round (after lock-in). Lives in the banner row. */
export function BoardButton({ game }: { game: PhoneGame }) {
  const lockIn = usePhoneGame((s) => s.lockIn);
  const nextRound = usePhoneGame((s) => s.nextRound);
  const haptic = useHaptic();

  if (game.phase === 'rank') {
    const ready = allPlaced(game);
    const left = trayPlayers(game).length;
    return (
      <Pressable
        disabled={!ready}
        onPress={() => {
          haptic('success');
          lockIn();
        }}
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready }}
        style={({ pressed }) => [styles.button, ready ? styles.lockReady : styles.lockWaiting, pressed && { opacity: 0.8 }]}
      >
        <Text style={[styles.buttonText, { color: ready ? colors.ink : colors.muted }]}>
          {ready ? 'Lock in' : `Lock in · ${left} left`}
        </Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={nextRound}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, styles.next, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.buttonText, { color: colors.ink }]} numberOfLines={1}>
        Next · {nextCaptain(game).name}
      </Text>
    </Pressable>
  );
}

// Plain values computed once: code inside useAnimatedStyle runs on the UI thread
// and can't call ordinary JavaScript functions like glow().
const SLOT_ON_BORDER = colors.electric;
const SLOT_OFF_BORDER = colors.line;
const SLOT_ON_FILL = `${colors.electric}2E`;
const SLOT_OFF_FILL = colors.slot;

function SlotOutline({ index, rect, hoverSlot }: { index: number; rect: Rect; hoverSlot: SharedValue<number> }) {
  const lit = useAnimatedStyle(() => ({
    borderColor: hoverSlot.value === index ? SLOT_ON_BORDER : SLOT_OFF_BORDER,
    backgroundColor: hoverSlot.value === index ? SLOT_ON_FILL : SLOT_OFF_FILL,
  }));
  return (
    <Animated.View style={[styles.slot, rectStyle(rect), lit]}>
      <Text style={styles.slotNumber}>{index + 1}</Text>
    </Animated.View>
  );
}

function MiniScale({ rect, low, high }: { rect: Rect; low: string; high: string }) {
  return (
    <View style={[styles.scale, rectStyle(rect)]}>
      <Text style={[styles.scaleLabel, { color: colors.ice }]} numberOfLines={1}>
        {low}
      </Text>
      <LinearGradient
        colors={scaleGradient}
        locations={scaleStops}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.scaleBar}
      />
      <Text style={[styles.scaleLabel, { color: colors.pink, textAlign: 'right' }]} numberOfLines={1}>
        {high}
      </Text>
    </View>
  );
}

const rectStyle = (r: Rect) => ({ position: 'absolute' as const, left: r.x, top: r.y, width: r.w, height: r.h });

const styles = StyleSheet.create({
  board: { flex: 1 },
  panel: { borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  panelHeader: { position: 'absolute', height: 18, justifyContent: 'center' },
  label: { fontFamily: fonts.bodySemi, fontSize: 11, letterSpacing: 0.6, color: colors.muted, textTransform: 'uppercase' },
  lockedBadge: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.red },
  revealInfo: { gap: 8, justifyContent: 'center' },
  revealTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, color: colors.ink },
  revealCount: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  slot: { borderRadius: 14, borderWidth: 2, borderStyle: 'dashed' },
  slotNumber: { position: 'absolute', left: 8, top: 5, fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted },
  scale: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  scaleLabel: {
    maxWidth: '35%',
    fontFamily: fonts.displayBold,
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  scaleBar: { flex: 1, height: 6, borderRadius: 3 },
  button: {
    width: 168,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  lockReady: { backgroundColor: colors.red, borderColor: colors.red, boxShadow: glow(colors.red, 20, '73') },
  lockWaiting: { backgroundColor: colors.night, borderColor: colors.line },
  next: { backgroundColor: colors.pink, borderColor: colors.pink, boxShadow: glow(colors.pink, 20, '73') },
  buttonText: { fontFamily: fonts.display, fontSize: 17, paddingHorizontal: 10 },
});
