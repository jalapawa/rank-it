import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, glow, scaleGradient, scaleStops } from '../theme';

/** The "1 to 10" bar with the prompt's low label over the left end and high label over the right. */
export function ScaleBar({ low, high }: { low: string; high: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.labels}>
        <Text style={[styles.label, { color: colors.ice, textShadowColor: `${colors.ice}80` }]}>{low}</Text>
        <Text style={[styles.label, styles.right, { color: colors.pink, textShadowColor: `${colors.pink}8C` }]}>
          {high}
        </Text>
      </View>
      <View style={styles.row}>
        <Badge text="1" color={colors.ice} />
        <LinearGradient
          colors={scaleGradient}
          locations={scaleStops}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.bar}
        />
        <Badge text="10" color={colors.pink} />
      </View>
    </View>
  );
}

function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color, boxShadow: glow(color, 14, '99') }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 8 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: 24 },
  label: {
    fontFamily: fonts.displayBold,
    fontSize: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
    flexShrink: 1,
  },
  right: { textAlign: 'right' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { flex: 1, height: 12, borderRadius: 6 },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    backgroundColor: colors.night,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.displayBold, fontSize: 14 },
});
