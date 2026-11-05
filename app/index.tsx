import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DrinkToggle } from '../components/DrinkToggle';
import { FireBorder } from '../components/FireBorder';
import { CardsIcon, GearIcon, PhoneIcon } from '../components/icons';
import { SpiceFlames } from '../components/SpiceFlames';
import { IconButton, ModeButton, Screen } from '../components/ui';
import { usePhoneGame } from '../store/phoneGame';
import { useSettings } from '../store/settings';
import { colors, fonts, scaleGradient, scaleStops } from '../theme';
import { playSound } from '../components/sounds';

export default function Home() {
  const spice = useSettings((s) => s.spice);
  const setSpice = useSettings((s) => s.setSpice);
  const haptics = useSettings((s) => s.haptics);
  const drinking = useSettings((s) => s.drinking);
  const setDrinking = useSettings((s) => s.setDrinking);
  const savedGame = usePhoneGame((s) => s.game);
  // Set while the super spicy unlock burns around the screen.
  const [fire, setFire] = useState<number | null>(null);

  return (
    <View style={styles.root}>
    <Screen style={styles.screen}>
      <View style={styles.left}>
        <View>
          <Text style={[styles.logo, { color: colors.ink, textShadowColor: `${colors.ice}8C` }]}>RANK</Text>
          <Text style={[styles.logo, { color: colors.pink, textShadowColor: `${colors.pink}99` }]}>IT!</Text>
        </View>
        <Text style={styles.tagline}>
          Everyone gets a secret number. Answer in character. Can the captain put you in order?
        </Text>
        <LinearGradient
          colors={scaleGradient}
          locations={scaleStops}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.miniScale}
        />
        <View style={styles.controls}>
          <SpiceFlames
            value={spice}
            onChange={(level) => {
              if (haptics) void Haptics.selectionAsync();
              playSound('tap');
              setSpice(level);
            }}
            onSuper={() => {
              playSound('swipe');
              setSpice(5);
              setFire(Date.now());
            }}
          />
          <DrinkToggle
            value={drinking}
            onChange={(mode) => {
              if (haptics) void (mode === 'heavy' ? Haptics.notificationAsync() : Haptics.selectionAsync());
              playSound(mode === 'off' ? 'tap' : 'shot');
              setDrinking(mode);
            }}
          />
        </View>
      </View>
      <View style={styles.right}>
        <ModeButton
          title="Card mode"
          subtitle="You have the physical number cards"
          color={colors.ice}
          icon={<CardsIcon color={colors.ice} />}
          onPress={() => router.push('/cards')}
        />
        <ModeButton
          title="Phone only"
          subtitle="3–10 players, one phone passed around"
          color={colors.pink}
          icon={<PhoneIcon color={colors.pink} />}
          onPress={() => router.push('/play')}
        />
        {/* Bottom row: Resume (when a game is saved) and the settings gear, side by side. */}
        <View style={styles.bottomRow}>
          {savedGame && (
            <Pressable
              onPress={() => router.push('/play/game')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.resume, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.resumeText}>Resume game</Text>
              <Text style={styles.resumeMeta}>
                Round {savedGame.round} · {savedGame.players.length} players
              </Text>
            </Pressable>
          )}
          <IconButton label="Settings" onPress={() => router.push('/settings')}>
            <GearIcon color={colors.muted} />
          </IconButton>
        </View>
      </View>
    </Screen>
      {/* Outside the padded screen, so the flames reach the very edges. */}
      {fire !== null && <FireBorder key={fire} onDone={() => setFire(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flexDirection: 'row', alignItems: 'center', gap: 40 },
  left: { flex: 1, gap: 14 },
  right: { width: 350, gap: 16 },
  bottomRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 },
  resume: {
    flex: 1,
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.electric,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resumeText: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  resumeMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  logo: {
    fontFamily: fonts.displayBold,
    fontSize: 72,
    lineHeight: 70,
    letterSpacing: 2,
    textShadowRadius: 20,
    textShadowOffset: { width: 0, height: 0 },
  },
  tagline: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, maxWidth: 290 },
  miniScale: { width: 220, height: 6, borderRadius: 3 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
});
