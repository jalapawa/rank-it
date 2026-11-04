// Small building blocks shared by several screens.

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, glow, SIDE_GUTTER } from '../theme';

/** Full-screen dark background that keeps content clear of the notch and home bar. */
export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        {
          flex: 1,
          backgroundColor: colors.night,
          paddingLeft: Math.max(insets.left, SIDE_GUTTER),
          paddingRight: Math.max(insets.right, SIDE_GUTTER),
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 16),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

export function ModeButton(props: {
  title: string;
  subtitle: string;
  color: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${props.title}. ${props.subtitle}`}
      style={({ pressed }) => [
        styles.modeButton,
        { borderColor: props.color, boxShadow: glow(props.color, 28, '4D') },
        pressed && styles.pressed,
      ]}
    >
      {props.icon}
      <View style={{ gap: 4, flexShrink: 1 }}>
        <Text style={styles.modeTitle}>{props.title}</Text>
        <Text style={styles.modeSubtitle}>{props.subtitle}</Text>
      </View>
    </Pressable>
  );
}

export function Toggle(props: { label: string; value: boolean; onChange: (on: boolean) => void; color: string }) {
  const { value, color } = props;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: value }}
      onPress={() => props.onChange(!value)}
      hitSlop={6}
      style={[
        styles.track,
        { backgroundColor: value ? color : colors.line, alignItems: value ? 'flex-end' : 'flex-start' },
        value && { boxShadow: glow(color, 16, '88') },
      ]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 22,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  modeTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
  modeSubtitle: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  track: { width: 60, height: 34, borderRadius: 17, padding: 3, justifyContent: 'center' },
  knob: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.ink },
});
