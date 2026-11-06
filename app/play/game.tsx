import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { DealView } from '../../components/game/DealView';
import { LeaveGameModal } from '../../components/game/LeaveGameModal';
import { PickView } from '../../components/game/PickView';
import { BoardButton, RankBoard } from '../../components/game/RankBoard';
import { BackIcon, PeopleIcon } from '../../components/icons';
import { IconButton, Screen } from '../../components/ui';
import { promptsById } from '../../content/deck';
import { useT } from '../../i18n';
import { usePhoneGame } from '../../store/phoneGame';
import { colors, fonts } from '../../theme';

// One route for the whole round. The phase in the game state decides which
// view shows, so the screens can never get out of step with the rules.
export default function Game() {
  const t = useT();
  const game = usePhoneGame((s) => s.game);
  const quit = usePhoneGame((s) => s.quit);

  const [leaving, setLeaving] = useState(false);
  const leave = () => setLeaving(true);
  const leaveModal = (
    <LeaveGameModal
      visible={leaving}
      round={game?.round ?? 1}
      onKeepPlaying={() => setLeaving(false)}
      onPause={() => {
        setLeaving(false);
        router.dismissTo('/'); // the game stays saved; Home shows "Resume game"
      }}
      onEnd={() => {
        setLeaving(false);
        router.dismissTo('/');
        quit();
      }}
    />
  );

  // End game + edit players, shown at the top of every phase.
  const quitButton = (
    <View style={styles.headerButtons}>
      <IconButton label={t.game.endGame} onPress={leave}>
        <BackIcon color={colors.muted} />
      </IconButton>
      <IconButton label={t.game.editPlayers} onPress={() => router.push('/play/edit')}>
        <PeopleIcon color={colors.muted} />
        {game?.pendingPlayers && <View style={styles.pendingDot} />}
      </IconButton>
    </View>
  );

  if (!game) {
    return (
      <Screen style={styles.center}>
        <Text style={styles.muted}>{t.game.noGame}</Text>
      </Screen>
    );
  }

  // Each phase gets its own key. When the key changes, the old view fades out
  // and the new one fades in on top of it.
  let key: string;
  let content: ReactNode;
  const entering = FadeIn.duration(260);
  const exiting = FadeOut.duration(160);

  if (game.phase === 'deal') {
    // One key per round, so passing the phone between players switches instantly
    // (DealView still gets a fresh start per player through its own key).
    key = `deal-${game.round}`;
    content = <DealView key={`${game.round}-${game.dealt}`} game={game} header={quitButton} />;
  } else if (game.phase === 'pick') {
    key = `pick-${game.round}`;
    content = <PickView game={game} header={quitButton} />;
  } else {
    const prompt = game.promptId ? promptsById.get(game.promptId) : undefined;
    if (!prompt) return null;
    const locked = game.phase === 'reveal';
    key = `board-${game.round}`; // ranking and reveal share one board, so lock-in doesn't remount it
    content = (
      <View style={styles.boardScreen}>
        <View style={styles.bannerRow}>
          {quitButton}
          <View style={[styles.banner, locked && styles.bannerLocked]}>
            <Text style={styles.bannerText} numberOfLines={2}>
              {prompt.text}
            </Text>
          </View>
          <BoardButton game={game} />
        </View>
        <RankBoard game={game} prompt={prompt} />
      </View>
    );
  }

  return (
    <Screen>
      <View style={styles.stage}>
        <Animated.View key={key} entering={entering} exiting={exiting} style={StyleSheet.absoluteFill}>
          {content}
        </Animated.View>
      </View>
      {leaveModal}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1 },
  boardScreen: { flex: 1, gap: 12 },
  headerButtons: { flexDirection: 'row', gap: 8 },
  // Shown on the players button while edits are waiting for the next round.
  pendingDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.electric,
  },
  muted: { fontFamily: fonts.body, color: colors.muted },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  banner: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.card,
    justifyContent: 'center',
    boxShadow: `0 0 0 2px ${colors.electric}, 0 0 26px ${colors.electric}66`,
  },
  bannerLocked: { boxShadow: `0 0 0 2px ${colors.red}, 0 0 26px ${colors.red}66` },
  bannerText: { fontFamily: fonts.display, fontSize: 17, lineHeight: 21, textAlign: 'center', color: colors.cardInk },
});
