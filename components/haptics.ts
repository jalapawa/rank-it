import * as Haptics from 'expo-haptics';

import { useSettings } from '../store/settings';

export type HapticKind = 'select' | 'impact' | 'success';

/** Returns a function that buzzes, but only if haptics are switched on in Settings. */
export function useHaptic() {
  const enabled = useSettings((s) => s.haptics);
  return (kind: HapticKind) => {
    if (!enabled) return;
    if (kind === 'select') void Haptics.selectionAsync();
    else if (kind === 'impact') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };
}
