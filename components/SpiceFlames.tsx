import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Spice } from '../engine/types';
import { colors, fonts, spiceColors, spiceNames } from '../theme';
import { FLAME_PATH } from './icons';

const LEVELS: Spice[] = [1, 2, 3, 4];

/** Four tappable flames; everything up to the chosen level lights up in that level's color. */
export function SpiceFlames({ value, onChange }: { value: Spice; onChange: (s: Spice) => void }) {
  const lit = spiceColors[value - 1];
  return (
    <View style={styles.box} accessibilityLabel="Spice level">
      <Text style={styles.name}>{spiceNames[value - 1]}</Text>
      {LEVELS.map((level) => {
        const on = level <= value;
        return (
          <Pressable
            key={level}
            onPress={() => onChange(level)}
            accessibilityRole="button"
            accessibilityLabel={`Spice ${level} of 4, ${spiceNames[level - 1]}`}
            accessibilityState={{ selected: level === value }}
            style={styles.flame}
          >
            <Svg width={24} height={26} viewBox="0 0 24 26">
              <Path
                d={FLAME_PATH}
                fill={on ? lit : 'none'}
                stroke={on ? lit : '#4A4580'}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  name: { width: 60, fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted },
  flame: { width: 34, height: 42, alignItems: 'center', justifyContent: 'center' },
});
