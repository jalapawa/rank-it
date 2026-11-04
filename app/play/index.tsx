import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BackIcon } from '../../components/icons';
import { IconButton, Screen } from '../../components/ui';
import { colors, fonts } from '../../theme';

// Placeholder: phone-only mode is Step 2 of the roadmap.
export default function PlayPlaceholder() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.back}>
        <IconButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <BackIcon color={colors.muted} />
        </IconButton>
      </View>
      <Text style={styles.title}>Phone-only mode</Text>
      <Text style={styles.body}>Coming in Step 2: players, dealing, the prompt pick and drag-to-rank.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  back: { position: 'absolute', top: 16, left: 44 },
  title: { fontFamily: fonts.displayBold, fontSize: 40, color: colors.pink },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: 'center', maxWidth: 420 },
});
