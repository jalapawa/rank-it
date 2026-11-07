import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { WrongRule } from '../engine/round';
import { deviceLanguage, type Lang } from '../i18n/lang';
import type { Spice } from '../engine/types';

/** Drinking game: off, on (a sip per wrong card), or heavy (sips per seat off). */
export type DrinkMode = 'off' | 'on' | 'heavy';
export const DRINK_MODES: DrinkMode[] = ['off', 'on', 'heavy'];

/** Heavy drinking judges cards by exact seat; otherwise only a broken order counts. */
export const wrongRuleFor = (mode: DrinkMode): WrongRule => (mode === 'heavy' ? 'exact' : 'order');

interface SettingsState {
  /** App texts and which deck new games use. */
  language: Lang;
  spice: Spice;
  includeActing: boolean;
  haptics: boolean;
  /** Show plain-language scale labels where a prompt has them. */
  easyScale: boolean;
  /** Drinking game: wrong cards cost sips (shown on the reveal). */
  drinking: DrinkMode;
  /** Sound effects on or off. */
  sound: boolean;
  setLanguage: (language: Lang) => void;
  setSpice: (spice: Spice) => void;
  setIncludeActing: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setEasyScale: (on: boolean) => void;
  setDrinking: (mode: DrinkMode) => void;
  setSound: (on: boolean) => void;
}

// `persist` writes these values to AsyncStorage on every change and reads
// them back when the app starts, so they survive closing the app.
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: deviceLanguage(),
      spice: 2,
      includeActing: true,
      haptics: true,
      easyScale: false,
      drinking: 'off',
      sound: true,
      setLanguage: (language) => set({ language }),
      setSpice: (spice) => set({ spice }),
      setIncludeActing: (includeActing) => set({ includeActing }),
      setHaptics: (haptics) => set({ haptics }),
      setEasyScale: (easyScale) => set({ easyScale }),
      setDrinking: (drinking) => set({ drinking }),
      setSound: (sound) => set({ sound }),
    }),
    {
      name: 'rankit-settings',
      storage: createJSONStorage(() => AsyncStorage),
      // Version 1: drinking went from on/off (true/false) to three modes.
      // Version 2: a language setting (starts as the phone's language).
      version: 2,
      migrate: (saved, version) => {
        const s = saved as Record<string, unknown>;
        if (version < 1) s.drinking = s.drinking === true ? 'on' : 'off';
        if (version < 2) s.language = deviceLanguage();
        return s as unknown as SettingsState;
      },
      partialize: (s) => ({
        language: s.language,
        spice: s.spice,
        includeActing: s.includeActing,
        haptics: s.haptics,
        easyScale: s.easyScale,
        drinking: s.drinking,
        sound: s.sound,
      }),
    },
  ),
);
