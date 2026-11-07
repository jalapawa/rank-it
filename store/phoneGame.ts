import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { deckFor } from '../content/deck';
import { dealNumbers, PROMPT_CHOICES } from '../engine/deal';
import { buildDeck } from '../engine/deck';
import { roundReducer, upcomingPlayers, type PhoneGame, type Player, type RoundAction } from '../engine/round';
import type { DeckFilter } from '../engine/types';

interface PhoneGameStore {
  game: PhoneGame | null;
  /** Kept so the deck can be refilled with the same settings mid-game. */
  filter: DeckFilter | null;
  start: (players: Player[], filter: DeckFilter) => void;
  dealNext: () => void;
  pick: (promptId: string) => void;
  /** The captain's own prompt instead of one of the 4. */
  pickCustom: (text: string, low: string, high: string) => void;
  /** Swipe: discard the 4 offered prompts and offer 4 new ones. */
  redraw: () => void;
  /** Queue an edited player list; it takes effect from the next round. */
  setPlayers: (players: Player[]) => void;
  /** Returns true if the board changed (so the dragged card knows whether to snap back). */
  place: (playerId: string, slot: number) => boolean;
  unplace: (playerId: string) => boolean;
  lockIn: () => void;
  reveal: (playerId: string) => void;
  nextRound: () => void;
  quit: () => void;
}

// Like the card-mode store: this is the only place with randomness.
// It prepares shuffles and dealt numbers, then hands them to the pure reducer.
//
// The game is plain data, so `persist` saves it to the phone after every
// action. If the app gets closed mid-game, it comes back exactly where it was.
export const usePhoneGame = create<PhoneGameStore>()(
  persist(
  (set, get) => {
  const dispatch = (action: RoundAction): boolean => {
    const before = get().game;
    const after = roundReducer(before, action);
    if (after !== before) set({ game: after });
    return after !== before;
  };
  const freshDeck = () => {
    const filter = get().filter;
    return filter ? buildDeck(deckFor(filter.language), filter) : [];
  };

  return {
    game: null,
    filter: null,
    start: (players, filter) => {
      set({ filter });
      dispatch({
        type: 'newGame',
        players,
        deck: freshDeck(),
        numbers: dealNumbers(players.map((p) => p.id)),
      });
    },
    dealNext: () => dispatch({ type: 'dealNext' }),
    pick: (promptId) => dispatch({ type: 'pick', promptId }),
    pickCustom: (text, low, high) => dispatch({ type: 'pickCustom', text, low, high }),
    redraw: () => {
      const game = get().game;
      // After the discards go to the back the deck only runs short if the whole filtered deck is tiny.
      const short = game && game.deck.length + game.choices.length < PROMPT_CHOICES * 2;
      dispatch({ type: 'redraw', refill: short ? freshDeck() : undefined });
    },
    setPlayers: (players) => dispatch({ type: 'setPlayers', players }),
    place: (playerId, slot) => dispatch({ type: 'place', playerId, slot }),
    unplace: (playerId) => dispatch({ type: 'unplace', playerId }),
    lockIn: () => dispatch({ type: 'lockIn' }),
    reveal: (playerId) => dispatch({ type: 'reveal', playerId }),
    nextRound: () => {
      const game = get().game;
      if (!game) return;
      // Deal for the list the next round will actually use (queued edits included),
      // and top the deck up if it's too low to offer the next 4 prompts.
      dispatch({
        type: 'nextRound',
        numbers: dealNumbers(upcomingPlayers(game).map((p) => p.id)),
        refill: game.deck.length < PROMPT_CHOICES ? freshDeck() : undefined,
      });
    },
    quit: () => set({ game: null }),
  };
},
    {
      name: 'rankit-game',
      // v2: rounds start with the pick, then dealing. Games saved in the old
      // order are dropped rather than resumed half-way through the wrong flow.
      version: 2,
      migrate: (saved, version) => {
        const s = saved as { game: PhoneGame | null; filter: DeckFilter | null };
        return version < 2 ? { game: null, filter: s?.filter ?? null } : s;
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ game: s.game, filter: s.filter }),
    },
  ),
);
