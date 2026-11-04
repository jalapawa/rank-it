import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

/** The white prompt card with a blue neon edge. */
export function PromptCard({ text }: { text: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 128,
    paddingVertical: 24,
    paddingHorizontal: 34,
    borderRadius: 26,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0 0 0 3px ${colors.electric}, 0 0 44px ${colors.electric}80`,
  },
  text: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 32,
    textAlign: 'center',
    color: colors.cardInk,
  },
});
