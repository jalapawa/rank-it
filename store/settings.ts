import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { WrongRule } from '../engine/round';
import type { Spice } from '../engine/types';

/** Drinking game: off, on (a shot per wrong card), or heavy (shots per seat off). */
export type DrinkMode = 'off' | 'on' | 'heavy';
export const DRINK_MODES: DrinkMode[] = ['off', 'on', 'heavy'];

/** Heavy drinking judges cards by exact seat; otherwise only a broken order counts. */
export const wrongRuleFor = (mode: DrinkMode): WrongRule => (mode === 'heavy' ? 'exact' : 'order');

interface SettingsState {
  spice: Spice;
  includeActing: boolean;
  haptics: boolean;
  /** Drinking game: wrong cards cost shots (shown on the reveal). */
  drinking: DrinkMode;
  /** Sound effects on or off. */
  sound: boolean;
  setSpice: (spice: Spice) => void;
  setIncludeActing: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setDrinking: (mode: DrinkMode) => void;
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
      drinking: 'off',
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
      // Version 1: drinking went from on/off (true/false) to three modes.
      version: 1,
      migrate: (saved, version) => {
        const s = saved as Record<string, unknown>;
        if (version < 1) s.drinking = s.drinking === true ? 'on' : 'off';
        return s as unknown as SettingsState;
      },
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
