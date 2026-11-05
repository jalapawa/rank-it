import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { captain, nextCaptain, type PhoneGame, type Player, type RoundDrinks } from '../../engine/round';
import { colors, fonts, glow } from '../../theme';
import { MugIcon, ShotIcon } from '../icons';

/** The themed popup frame (same look as the leave-game panel). Tapping outside cancels. */
function Dialog(props: { visible: boolean; accent: string; onCancel: () => void; children: ReactNode }) {
  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}
      onRequestClose={props.onCancel}
    >
      <Animated.View entering={FadeIn.duration(160)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onCancel} accessibilityLabel="Close" />
        <Animated.View
          entering={ZoomIn.duration(220)}
          style={[styles.panel, { borderColor: props.accent, boxShadow: glow(props.accent, 40, '59') }]}
          accessibilityViewIsModal
        >
          {props.children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function Button(props: { label: string; onPress: () => void; primary?: string; outline?: string }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        props.primary
          ? { backgroundColor: props.primary, borderColor: props.primary, boxShadow: glow(props.primary, 18, '73') }
          : { backgroundColor: colors.night, borderColor: props.outline ?? colors.line },
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.buttonText} numberOfLines={1}>
        {props.label}
      </Text>
    </Pressable>
  );
}

/** "Lock in with cards still in the tray?" Those players sit this round out. */
export function LockInConfirmModal(props: { visible: boolean; left: Player[]; onCancel: () => void; onConfirm: () => void }) {
  const names = props.left.map((p) => p.name);
  const list = names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return (
    <Dialog visible={props.visible} accent={colors.red} onCancel={props.onCancel}>
      <Text style={styles.title}>Not everyone's placed</Text>
      <Text style={styles.body}>
        {props.left.length === 1 ? `${list} is` : `${list} are`} still in the tray. Lock in anyway? Their{' '}
        {props.left.length === 1 ? 'card sits' : 'cards sit'} this round out.
      </Text>
      <View style={styles.buttons}>
        <Button label="Keep ranking" onPress={props.onCancel} outline={colors.electric} />
        <Button label="Lock in anyway" onPress={props.onConfirm} primary={colors.red} />
      </View>
    </Dialog>
  );
}

/** Who drinks how much this round, shown before moving on to the next round. */
export function DrinkSummaryModal(props: {
  visible: boolean;
  game: PhoneGame;
  heavy: boolean;
  drinks: RoundDrinks;
  onBack: () => void;
  onNext: () => void;
}) {
  const { game } = props;
  const { sips, chug, gives } = props.drinks;
  const lead = captain(game);
  const drinkers = game.players
    .filter((p) => (sips[p.id] ?? 0) > 0)
    .sort((a, b) => sips[b.id] - sips[a.id]);
  const total = drinkers.reduce((sum, p) => sum + sips[p.id], 0);
  const accent = props.heavy ? colors.pink : colors.gold;
  const chugger = chug ? game.players.find((p) => p.id === chug) : undefined;

  let title: ReactNode;
  if (gives > 0) title = <Text style={[styles.title, { color: colors.ice }]}>Perfect round!</Text>;
  else if (drinkers.length === 0 && !chugger) title = <Text style={[styles.title, { color: colors.ice }]}>Perfect order!</Text>;
  else
    title = (
      <View style={styles.titleRow}>
        <Text style={[styles.title, props.heavy && styles.titleHeavy]}>{props.heavy ? 'Drink up!' : 'Drinks this round'}</Text>
        {total > 0 && (
          <Text style={styles.total}>
            {total} {total === 1 ? 'sip' : 'sips'}
          </Text>
        )}
      </View>
    );

  return (
    <Dialog visible={props.visible} accent={accent} onCancel={props.onBack}>
      {title}
      {gives > 0 && (
        <Text style={styles.body}>
          <Text style={{ color: lead.color }}>{lead.name}</Text> got every card right and hands out {gives} sips to
          anyone they like.
        </Text>
      )}
      {gives === 0 && drinkers.length === 0 && !chugger && <Text style={styles.body}>Nobody drinks this round.</Text>}
      {(chugger || drinkers.length > 0) && (
        <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
          {chugger && (
            <View style={[styles.row, styles.chugRow]}>
              <Text style={[styles.name, { color: chugger.color }]} numberOfLines={1}>
                {chugger.name}
                <Text style={styles.captain}>  captain</Text>
              </Text>
              <MugIcon color={colors.gold} size={20} />
              <Text style={[styles.count, { color: colors.red }]}>CHUG</Text>
            </View>
          )}
          {drinkers.map((p) => (
            <View key={p.id} style={[styles.row, { borderColor: `${p.color}66` }]}>
              <Text style={[styles.name, { color: p.color }]} numberOfLines={1}>
                {p.name}
                {p.id === lead.id ? <Text style={styles.captain}>  captain</Text> : null}
              </Text>
              <View style={styles.glasses}>
                {Array.from({ length: Math.min(sips[p.id], 4) }, (_, i) => (
                  <ShotIcon key={i} color={colors.gold} size={16} filled />
                ))}
              </View>
              <Text style={styles.count}>×{sips[p.id]}</Text>
            </View>
          ))}
        </ScrollView>
      )}
      <View style={styles.buttons}>
        <Button label="Back to the board" onPress={props.onBack} outline={colors.electric} />
        <Button label={`Next · ${nextCaptain(game).name}`} onPress={props.onNext} primary={colors.pink} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5, 4, 12, 0.78)', alignItems: 'center', justifyContent: 'center' },
  panel: {
    width: 600,
    maxWidth: '88%',
    maxHeight: '92%',
    paddingHorizontal: 26,
    paddingVertical: 20,
    borderRadius: 26,
    borderWidth: 2,
    backgroundColor: colors.surface,
    gap: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  titleHeavy: {
    color: colors.gold,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    textShadowColor: `${colors.pink}CC`,
    textShadowRadius: 16,
    textShadowOffset: { width: 0, height: 0 },
  },
  total: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.muted },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  list: { flexGrow: 0 },
  // Two columns, so 10 players still fit on a landscape screen.
  listContent: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: {
    width: '48.5%',
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: colors.night,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chugRow: { borderColor: colors.red, backgroundColor: colors.wrongFace },
  name: { flex: 1, fontFamily: fonts.display, fontSize: 16 },
  captain: { fontFamily: fonts.bodySemi, fontSize: 10, color: colors.muted, textTransform: 'uppercase' },
  glasses: { flexDirection: 'row', gap: 1 },
  count: { minWidth: 30, textAlign: 'right', fontFamily: fonts.displayBold, fontSize: 18, color: colors.gold },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 6 },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: fonts.display, fontSize: 16, color: colors.ink, textAlign: 'center' },
});
