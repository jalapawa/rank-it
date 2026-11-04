import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { CardsIcon, GearIcon, PhoneIcon } from '../components/icons';
import { SpiceFlames } from '../components/SpiceFlames';
import { IconButton, ModeButton, Screen } from '../components/ui';
import { useSettings } from '../store/settings';
import { colors, fonts, scaleGradient, scaleStops } from '../theme';

export default function Home() {
  const spice = useSettings((s) => s.spice);
  const setSpice = useSettings((s) => s.setSpice);
  const haptics = useSettings((s) => s.haptics);

  return (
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
          <IconButton label="Settings" onPress={() => router.push('/settings')}>
            <GearIcon color={colors.muted} />
          </IconButton>
          <SpiceFlames
            value={spice}
            onChange={(level) => {
              if (haptics) void Haptics.selectionAsync();
              setSpice(level);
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
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flexDirection: 'row', alignItems: 'center', gap: 40 },
  left: { flex: 1, gap: 14 },
  right: { width: 370, gap: 18 },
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
