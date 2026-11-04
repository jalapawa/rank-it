import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { MAX_PLAYERS } from '../engine/deal';
import type { Player } from '../engine/round';
import { playerColors } from '../theme';

interface PlayersState {
  roster: Player[];
  add: (name: string) => void;
  remove: (id: string) => void;
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// The roster is remembered between games, so the same group doesn't retype names.
export const usePlayers = create<PlayersState>()(
  persist(
    (set, get) => ({
      roster: [],
      add: (raw) => {
        const name = raw.trim();
        const { roster } = get();
        if (!name || roster.length >= MAX_PLAYERS) return;
        if (roster.some((p) => p.name.toLowerCase() === name.toLowerCase())) return;
        const used = new Set(roster.map((p) => p.color));
        const color = playerColors.find((c) => !used.has(c)) ?? playerColors[roster.length % playerColors.length];
        set({ roster: [...roster, { id: newId(), name, color }] });
      },
      remove: (id) => set({ roster: get().roster.filter((p) => p.id !== id) }),
    }),
    { name: 'rankit-players', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
