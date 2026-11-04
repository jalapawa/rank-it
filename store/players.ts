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
  /** Move a player to a new seat (index), shifting the others along. */
  move: (id: string, toIndex: number) => void;
  /** Replace the whole list (used to start mid-game edits from the game's current players). */
  setRoster: (roster: Player[]) => void;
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
      move: (id, toIndex) => {
        const roster = [...get().roster];
        const from = roster.findIndex((p) => p.id === id);
        if (from < 0 || toIndex < 0 || toIndex >= roster.length || from === toIndex) return;
        const [player] = roster.splice(from, 1);
        roster.splice(toIndex, 0, player);
        set({ roster });
      },
      setRoster: (roster) => set({ roster }),
    }),
    { name: 'rankit-players', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
