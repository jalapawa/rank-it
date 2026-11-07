import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import {
  allPlaced,
  allRevealed as everyCardUp,
  canLockIn,
  captain,
  correctSeats,
  nextCaptain,
  nextToReveal,
  placedIds,
  roundDrinks,
  roundSips,
  seatsOff,
  trayPlayers,
  wrongCards,
  type PhoneGame,
} from '../../engine/round';
import type { Prompt } from '../../engine/types';
import { usePhoneGame } from '../../store/phoneGame';
import { useT } from '../../i18n';
import { useSettings, wrongRuleFor } from '../../store/settings';
import { colors, fonts, glow, scaleGradient, scaleStops } from '../../theme';
import { useHaptic } from '../haptics';
import { useScale } from '../useScale';
import { BoardCard } from './BoardCard';
import { boardLayout, inRect, slotSpot, type Rect } from './boardLayout';
import { DrinkSummaryModal, LockInConfirmModal } from './RoundDialogs';
import { MugIcon } from '../icons';
import { BigMoment, ChugBadge, Confetti, FlyingShot, GiveBadge, ShotBadge } from './ShotEffects';
import { playSound } from '../sounds';

interface Flight {
  key: string;
  /** Whose sip counter this glass adds to when it lands */
  target: string;
  delay: number;
}

/** The ranking board, used both while ranking and after lock-in for the reveal. */
export function RankBoard({ game, prompt }: { game: PhoneGame; prompt: Prompt }) {
  const t = useT();
  const scale = useScale(prompt);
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
  const drinkMode = useSettings((s) => s.drinking);
  const drinking = drinkMode !== 'off';
  // Heavy drinking judges every card by its exact seat (see engine/round.ts).
  const rule = wrongRuleFor(drinkMode);

  // Wrong cards are derived from the game state (see engine/round.ts).
  const wrong = wrongCards(game, rule);
  const lead = captain(game);
  const onBoard = placedIds(game).length;
  const satOut = count - onBoard;

  const next = nextToReveal(game);
  // Once every card is up, wrong cards show the seat they belonged in.
  const allRevealed = everyCardUp(game);
  const seats = allRevealed ? correctSeats(game) : {};

  // Drinking mode: for each newly wrong card, glasses fly in to that card and
  // to the captain. Normal: one each (just one if it's the captain's own card).
  // Heavy: one per seat off to the card, one to the captain (or, for the
  // captain's own card, one per seat off). Counters only go up when a glass
  // lands. Sips already owed when this board opened (e.g. after resuming)
  // show straight away.
  const seenWrong = useRef(new Set(wrong));
  const [flights, setFlights] = useState<Flight[]>([]);
  const [landed, setLanded] = useState<Record<string, number>>(() => roundSips(game, rule));
  useEffect(() => {
    if (!layout) return;
    const fresh = wrong.filter((id) => !seenWrong.current.has(id));
    if (fresh.length === 0) return;
    fresh.forEach((id) => seenWrong.current.add(id));
    haptic('impact');
    if (!drinking) {
      setLanded(roundSips(game, rule));
      return;
    }
    const off = seatsOff(game);
    const glasses: Flight[] = [];
    const STAGGER = 140;
    for (const id of fresh) {
      const own = rule === 'exact' ? off[id] : 1; // glasses for this card
      if (id === lead.id) {
        for (let k = 0; k < own; k++) glasses.push({ key: `${game.round}-${id}-own-${k}`, target: id, delay: k * STAGGER });
      } else {
        for (let k = 0; k < own; k++) glasses.push({ key: `${game.round}-${id}-card-${k}`, target: id, delay: k * STAGGER });
        glasses.push({ key: `${game.round}-${id}-captain`, target: lead.id, delay: own * STAGGER + 180 });
      }
    }
    setFlights((f) => [...f, ...glasses]);
  }, [wrong.join(','), layout]); // eslint-disable-line react-hooks/exhaustive-deps

  // Heavy drinking endings, once every card is up: the captain chugs (all
  // wrong) or hands out sips (all right). Plays after the last glasses land.
  // If the round was already over when this board opened (resume), the
  // badges show without the big moment.
  const drinks = roundDrinks(game, rule);
  const ending = drinks.chug ? 'chug' : drinks.gives > 0 ? 'perfect' : null;
  const [finale, setFinale] = useState<'playing' | 'shown' | null>(() => (ending ? 'shown' : null));
  useEffect(() => {
    if (!ending || finale || flights.length > 0) return;
    const t = setTimeout(() => {
      setFinale('playing');
      haptic('success');
      playSound(ending === 'chug' ? 'wrong' : 'chime');
    }, 350);
    return () => clearTimeout(t);
  }, [ending, finale, flights.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (finale !== 'playing') return;
    const t = setTimeout(() => setFinale('shown'), 2300);
    return () => clearTimeout(t);
  }, [finale]);
  const showEnding = drinking && finale !== null;

  // Sip counters sit on each card's top-right corner; glasses fly in from the top centre.
  const slotOf = (id: string) => (layout ? layout.slots[game.slots.indexOf(id)] : undefined);
  const corner = (r: Rect) => ({ x: r.x + r.w - 6, y: r.y + 6 });
  const launch = layout ? { x: layout.scaleBar.w / 2, y: -20 } : { x: 0, y: 0 };

  const onDrop = (playerId: string, slot: number, cx: number, cy: number): boolean => {
    if (!layout || !ranking) return false;
    let changed = false;
    if (slot >= 0) changed = place(playerId, slot);
    else if (inRect(layout.panel, cx, cy)) changed = unplace(playerId);
    if (changed) {
      haptic('select');
      playSound('tap');
    }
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
              <Text style={styles.label}>{tray.length > 0 ? t.board.toPlace(tray.length) : t.board.allPlaced}</Text>
            ) : (
              <Text style={styles.lockedBadge}>{t.board.lockedIn}</Text>
            )}
          </View>

          {!ranking && (
            <View style={[styles.revealInfo, rectStyle(layout.trayArea)]}>
              <Text style={styles.revealTitle}>{next ? t.board.tapGlowing : t.board.allRevealed}</Text>
              <Text style={styles.revealCount}>
                {t.board.revealed(game.revealed.length, onBoard)}
                {satOut > 0 ? t.board.satOut(satOut) : ''}
              </Text>
            </View>
          )}

          {layout.slots.map((rect, i) => (
            <SlotOutline key={i} index={i} rect={rect} hoverSlot={hoverSlot} />
          ))}

          <MiniScale rect={layout.scaleBar} low={scale.low} high={scale.high} />

          {/* Cards flip left to right: the next one gets a pulsing outline. */}
          {next && slotOf(next) && <NextOutline rect={slotOf(next)!} />}

          {game.players.map((player) => {
            const slot = game.slots.indexOf(player.id);
            if (!ranking && slot < 0) return null; // left in the tray at lock-in: sits this round out
            const home = slot >= 0 ? slotSpot(layout.slots[slot]) : layout.traySpot(tray.indexOf(player), tray.length);
            const faceUp = game.revealed.includes(player.id);
            return (
              <BoardCard
                wrong={wrong.includes(player.id)}
                belongsIn={allRevealed && wrong.includes(player.id) ? seats[player.id] + 1 : undefined}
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
                  player.id === next
                    ? () => {
                        haptic('impact');
                        // Buzzer if this flip marks any card wrong (this one or the one before).
                        const after = wrongCards({ ...game, revealed: [...game.revealed, player.id] }, rule);
                        playSound(after.length > wrong.length ? 'wrong' : 'reveal');
                        reveal(player.id);
                      }
                    : undefined
                }
              />
            );
          })}

          {/* Drinking mode: sip counters (1 on each wrong card, the captain's tally on theirs). */}
          {drinking &&
            !ranking &&
            Object.entries(landed).map(([id, n]) => {
              const r = slotOf(id);
              if (showEnding && ending === 'chug' && id === drinks.chug) return null; // replaced by the chug badge
              return r && n > 0 ? <ShotBadge key={`sip-${id}`} {...corner(r)} count={n} /> : null;
            })}
          {showEnding && slotOf(lead.id) && (
            ending === 'chug' ? (
              <ChugBadge {...corner(slotOf(lead.id)!)} />
            ) : (
              <GiveBadge {...corner(slotOf(lead.id)!)} count={drinks.gives} />
            )
          )}
          {drinking && finale === 'playing' && size && (
            <>
              {ending === 'perfect' && <Confetti width={size.w} height={size.h} />}
              <BigMoment
                title={ending === 'chug' ? t.board.chug : t.board.perfect}
                subtitle={
                  ending === 'chug' ? t.board.chugSub(lead.name) : t.board.perfectSub(lead.name, drinks.gives)
                }
                color={ending === 'chug' ? colors.red : colors.ice}
                icon={ending === 'chug' ? <MugIcon color={colors.gold} size={56} /> : undefined}
              />
            </>
          )}
          {drinking &&
            flights.map((f) => {
              const r = slotOf(f.target);
              if (!r) return null;
              return (
                <FlyingShot
                  key={f.key}
                  from={launch}
                  to={corner(r)}
                  delay={f.delay}
                  onLand={() => {
                    setFlights((all) => all.filter((x) => x.key !== f.key));
                    setLanded((m) => ({ ...m, [f.target]: (m[f.target] ?? 0) + 1 }));
                    haptic('success');
                    playSound('shot');
                  }}
                />
              );
            })}
        </>
      )}
    </View>
  );
}

/**
 * Lock in (while ranking) or Next round (after the reveal). Lives in the banner row.
 * Lock in works with cards still in the tray, after a confirm. Next round only
 * unlocks once every card is face up, and in drinking mode shows who drinks first.
 */
export function BoardButton({ game }: { game: PhoneGame }) {
  const t = useT();
  const lockIn = usePhoneGame((s) => s.lockIn);
  const nextRound = usePhoneGame((s) => s.nextRound);
  const drinkMode = useSettings((s) => s.drinking);
  const haptic = useHaptic();
  const [confirming, setConfirming] = useState(false);
  const [summary, setSummary] = useState(false);

  const doLockIn = () => {
    setConfirming(false);
    haptic('success');
    playSound('lock');
    lockIn();
  };
  const doNextRound = () => {
    setSummary(false);
    playSound('chime');
    nextRound();
  };

  if (game.phase === 'rank') {
    const ready = canLockIn(game);
    const full = allPlaced(game);
    const left = trayPlayers(game).length;
    return (
      <>
        <Pressable
          disabled={!ready}
          onPress={() => {
            if (full) return doLockIn();
            haptic('impact');
            setConfirming(true);
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: !ready }}
          style={({ pressed }) => [
            styles.button,
            full ? styles.lockReady : ready ? styles.lockPartial : styles.lockWaiting,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Text
            style={[styles.buttonText, { color: ready ? colors.ink : colors.muted }]}
            numberOfLines={1}
            adjustsFontSizeToFit // German and Spanish run longer than English
            minimumFontScale={0.7}
          >
            {full ? t.board.lockIn : t.board.lockInLeft(left)}
          </Text>
        </Pressable>
        <LockInConfirmModal
          visible={confirming}
          left={trayPlayers(game)}
          onCancel={() => setConfirming(false)}
          onConfirm={doLockIn}
        />
      </>
    );
  }

  const done = everyCardUp(game);
  return (
    <>
      <Pressable
        disabled={!done}
        onPress={() => {
          if (drinkMode === 'off') return doNextRound();
          haptic('impact');
          setSummary(true);
        }}
        accessibilityRole="button"
        accessibilityState={{ disabled: !done }}
        style={({ pressed }) => [styles.button, done ? styles.next : styles.lockWaiting, pressed && { opacity: 0.8 }]}
      >
        <Text
          style={[styles.buttonText, { color: done ? colors.ink : colors.muted }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {t.board.next(nextCaptain(game).name)}
        </Text>
      </Pressable>
      {drinkMode !== 'off' && (
        <DrinkSummaryModal
          visible={summary}
          game={game}
          heavy={drinkMode === 'heavy'}
          drinks={roundDrinks(game, wrongRuleFor(drinkMode))}
          onBack={() => setSummary(false)}
          onNext={doNextRound}
        />
      )}
    </>
  );
}

// Plain values computed once: code inside useAnimatedStyle runs on the UI thread
// and can't call ordinary JavaScript functions like glow().
const SLOT_ON_BORDER = colors.electric;
const SLOT_OFF_BORDER = colors.line;
const SLOT_ON_FILL = `${colors.electric}2E`;
const SLOT_OFF_FILL = colors.slot;

/** A softly pulsing outline around the next card to flip. */
function NextOutline({ rect }: { rect: Rect }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withSequence(withTiming(1, { duration: 650 }), withTiming(0, { duration: 650 })), -1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * pulse.value, transform: [{ scale: 1 + 0.03 * pulse.value }] }));
  const pad = 6;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.nextOutline,
        { left: rect.x - pad, top: rect.y - pad, width: rect.w + 2 * pad, height: rect.h + 2 * pad },
        style,
      ]}
    />
  );
}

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
  nextOutline: {
    position: 'absolute',
    zIndex: 5,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colors.ice,
    boxShadow: glow(colors.ice, 18, '99'),
  },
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
  // Some cards still in the tray: allowed, but asks first.
  lockPartial: { backgroundColor: colors.night, borderColor: colors.red },
  next: { backgroundColor: colors.pink, borderColor: colors.pink, boxShadow: glow(colors.pink, 20, '73') },
  buttonText: { fontFamily: fonts.display, fontSize: 17, paddingHorizontal: 10 },
});
