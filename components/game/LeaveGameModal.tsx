import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { colors, fonts, glow } from '../../theme';

/**
 * The themed "leave this game?" panel. Because games are saved after every
 * action, leaving doesn't have to mean losing it: pausing keeps it for Resume.
 */
export function LeaveGameModal(props: {
  visible: boolean;
  round: number;
  onKeepPlaying: () => void;
  onPause: () => void;
  onEnd: () => void;
}) {
  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}
      onRequestClose={props.onKeepPlaying} // Android back button = keep playing
    >
      <Animated.View entering={FadeIn.duration(160)} style={styles.backdrop}>
        {/* Tapping outside the panel also keeps playing. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onKeepPlaying} accessibilityLabel="Keep playing" />
        <Animated.View entering={ZoomIn.duration(220)} style={styles.panel} accessibilityViewIsModal>
          <Text style={styles.title}>Leave the game?</Text>
          <Text style={styles.body}>
            You're in round {props.round}. Pause to pick it up later from the home screen, or end it for good.
          </Text>
          <View style={styles.buttons}>
            <Pressable
              onPress={props.onKeepPlaying}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.keep, pressed && styles.pressed]}
            >
              <Text style={styles.buttonText}>Keep playing</Text>
            </Pressable>
            <Pressable
              onPress={props.onPause}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.pause, pressed && styles.pressed]}
            >
              <Text style={styles.buttonText}>Pause & go home</Text>
            </Pressable>
            <Pressable
              onPress={props.onEnd}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.end, pressed && styles.pressed]}
            >
              <Text style={[styles.buttonText, { color: colors.red }]}>End game</Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 4, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    width: 520,
    maxWidth: '86%',
    paddingHorizontal: 28,
    paddingVertical: 24,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.pink,
    boxShadow: glow(colors.pink, 40, '59'),
    gap: 10,
  },
  title: { fontFamily: fonts.displayBold, fontSize: 30, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  button: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  keep: { backgroundColor: colors.pink, borderColor: colors.pink, boxShadow: glow(colors.pink, 18, '73') },
  pause: { backgroundColor: colors.night, borderColor: colors.electric },
  end: { backgroundColor: colors.night, borderColor: colors.red },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: fonts.display, fontSize: 16, color: colors.ink, textAlign: 'center' },
});
