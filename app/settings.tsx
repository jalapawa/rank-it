import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useHaptic } from '../components/haptics';
import { BackIcon } from '../components/icons';
import { IconButton, Screen, Toggle } from '../components/ui';
import { playSound } from '../components/sounds';
import { LANGUAGES, stringsFor, useT } from '../i18n';
import { useSettings } from '../store/settings';
import { colors, fonts, glow } from '../theme';

export default function Settings() {
  const t = useT();
  const haptic = useHaptic();
  const language = useSettings((s) => s.language);
  const setLanguage = useSettings((s) => s.setLanguage);
  const includeActing = useSettings((s) => s.includeActing);
  const setIncludeActing = useSettings((s) => s.setIncludeActing);
  const haptics = useSettings((s) => s.haptics);
  const setHaptics = useSettings((s) => s.setHaptics);
  const easyScale = useSettings((s) => s.easyScale);
  const setEasyScale = useSettings((s) => s.setEasyScale);
  const sound = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);

  return (
    <Screen style={styles.screen}>
      <View style={styles.left}>
        <View style={styles.titleRow}>
          <IconButton label={t.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <BackIcon color={colors.muted} />
          </IconButton>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            {t.common.settings}
          </Text>
        </View>
        <Text style={styles.note}>{t.settings.note}</Text>
      </View>
      <ScrollView style={styles.right} contentContainerStyle={styles.rows}>
        <Row title={t.settings.language} subtitle={t.settings.languageSub}>
          {/* Each language is written in itself, so it's findable whatever the app is set to. */}
          <View style={styles.langs} accessibilityRole="radiogroup">
            {LANGUAGES.map((lang) => {
              const on = lang === language;
              return (
                <Pressable
                  key={lang}
                  onPress={() => {
                    haptic('select');
                    setLanguage(lang);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={[styles.lang, on && styles.langOn]}
                >
                  <Text style={[styles.langText, on && { color: colors.ink }]}>{stringsFor(lang).languageName}</Text>
                </Pressable>
              );
            })}
          </View>
        </Row>
        <Row title={t.settings.easyScale} subtitle={t.settings.easyScaleSub}>
          <Toggle label={t.settings.easyScale} value={easyScale} onChange={setEasyScale} color={colors.ice} />
        </Row>
        <Row title={t.settings.acting} subtitle={t.settings.actingSub}>
          <Toggle label={t.settings.acting} value={includeActing} onChange={setIncludeActing} color={colors.pink} />
        </Row>
        <Row title={t.settings.sound} subtitle={t.settings.soundSub}>
          <Toggle
            label={t.settings.sound}
            value={sound}
            onChange={(on) => {
              setSound(on);
              if (on) playSound('chime'); // a quick test that sound works
            }}
            color={colors.violet}
          />
        </Row>
        <Row title={t.settings.haptics} subtitle={t.settings.hapticsSub}>
          <Toggle label={t.settings.haptics} value={haptics} onChange={setHaptics} color={colors.electric} />
        </Row>
      </ScrollView>
    </Screen>
  );
}

function Row({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flexDirection: 'row', gap: 36 },
  left: { width: 220, gap: 14, paddingTop: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flexShrink: 1, fontFamily: fonts.display, fontSize: 30, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
  // Scrolls if the rows don't fit (five rows on a small landscape phone).
  right: { flex: 1 },
  rows: { gap: 8, paddingVertical: 8, flexGrow: 1, justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  rowTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  rowSubtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  langs: { flexDirection: 'row', gap: 6 },
  lang: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.night,
    justifyContent: 'center',
  },
  langOn: { borderColor: colors.ice, borderWidth: 2, boxShadow: glow(colors.ice, 12, '59') },
  langText: { fontFamily: fonts.display, fontSize: 14, color: colors.muted },
});
