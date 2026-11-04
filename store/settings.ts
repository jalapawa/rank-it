import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Spice } from '../engine/types';

interface SettingsState {
  spice: Spice;
  includeActing: boolean;
  haptics: boolean;
  /** Drinking game: wrong cards cost shots (shown on the reveal). */
  drinking: boolean;
  /** Sound effects on or off. */
  sound: boolean;
  setSpice: (spice: Spice) => void;
  setIncludeActing: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setDrinking: (on: boolean) => void;
  setSound: (on: boolean) => void;
}

// `persist` writes these values to AsyncStorage on every change and reads
// them back when the app starts, so they survive closing the app.
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      spice: 2,
      includeActing: true,
      haptics: true,
      drinking: false,
      sound: true,
      setSpice: (spice) => set({ spice }),
      setIncludeActing: (includeActing) => set({ includeActing }),
      setHaptics: (haptics) => set({ haptics }),
      setDrinking: (drinking) => set({ drinking }),
      setSound: (sound) => set({ sound }),
    }),
    {
      name: 'rankit-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        spice: s.spice,
        includeActing: s.includeActing,
        haptics: s.haptics,
        drinking: s.drinking,
        sound: s.sound,
      }),
    },
  ),
);
