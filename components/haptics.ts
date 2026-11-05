import * as Haptics from 'expo-haptics';

import { useSettings } from '../store/settings';

export type HapticKind = 'select' | 'light' | 'impact' | 'success';

/**
 * Buzz once. Every haptic in the app goes through here, because not every
 * phone supports every kind (some Android phones have no "selection" tick):
 * an unsupported kind falls back to a light tap, and a phone with no
 * vibration at all just stays quiet instead of showing an error.
 */
export function buzz(kind: HapticKind) {
  const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  const run = (): Promise<void> => {
    if (kind === 'select') return Haptics.selectionAsync().catch(light);
    if (kind === 'light') return light();
    if (kind === 'impact') return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };
  try {
    run().catch(() => {});
  } catch {
    // thrown before any promise existed: no haptics on this phone
  }
}

/** Returns a function that buzzes, but only if haptics are switched on in Settings. */
export function useHaptic() {
  const enabled = useSettings((s) => s.haptics);
  return (kind: HapticKind) => {
    if (enabled) buzz(kind);
  };
}
