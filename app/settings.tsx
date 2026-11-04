import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackIcon } from '../components/icons';
import { IconButton, Screen, Toggle } from '../components/ui';
import { playSound } from '../components/sounds';
import { useSettings } from '../store/settings';
import { colors, fonts } from '../theme';

export default function Settings() {
  const includeActing = useSettings((s) => s.includeActing);
  const setIncludeActing = useSettings((s) => s.setIncludeActing);
  const haptics = useSettings((s) => s.haptics);
  const setHaptics = useSettings((s) => s.setHaptics);
  const sound = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);

  return (
    <Screen style={styles.screen}>
      <View style={styles.left}>
        <View style={styles.titleRow}>
          <IconButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <BackIcon color={colors.muted} />
          </IconButton>
          <Text style={styles.title}>Settings</Text>
        </View>
        <Text style={styles.note}>Saved on this phone. Spice lives on the home screen.</Text>
      </View>
      <View style={styles.right}>
        <Row title="Acting prompts" subtitle="Off: only talk and finish-the-sentence prompts">
          <Toggle label="Acting prompts" value={includeActing} onChange={setIncludeActing} color={colors.pink} />
        </Row>
        <Row title="Sound effects" subtitle="Clicks, flips, buzzers and clinks">
          <Toggle
            label="Sound effects"
            value={sound}
            onChange={(on) => {
              setSound(on);
              if (on) playSound('chime'); // a quick test that sound works
            }}
            color={colors.violet}
          />
        </Row>
        <Row title="Haptics" subtitle="A small buzz on taps">
          <Toggle label="Haptics" value={haptics} onChange={setHaptics} color={colors.electric} />
        </Row>
      </View>
    </Screen>
  );
}

function Row({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flexDirection: 'row', gap: 40 },
  left: { width: 220, gap: 14, paddingTop: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 30, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
  right: { flex: 1, gap: 12, justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2A2650',
    backgroundColor: colors.surface,
  },
  rowTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  rowSubtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
