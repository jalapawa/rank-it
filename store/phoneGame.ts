import { create } from 'zustand';

import { deck } from '../content/deck';
import { dealNumbers, PROMPT_CHOICES } from '../engine/deal';
import { filterDeck } from '../engine/deck';
import { roundReducer, type PhoneGame, type Player, type RoundAction } from '../engine/round';
import { shuffle } from '../engine/shuffle';
import type { DeckFilter } from '../engine/types';

interface PhoneGameStore {
  game: PhoneGame | null;
  /** Kept so the deck can be refilled with the same settings mid-game. */
  filter: DeckFilter | null;
  start: (players: Player[], filter: DeckFilter) => void;
  dealNext: () => void;
  pick: (promptId: string) => void;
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
export const usePhoneGame = create<PhoneGameStore>()((set, get) => {
  const dispatch = (action: RoundAction): boolean => {
    const before = get().game;
    const after = roundReducer(before, action);
    if (after !== before) set({ game: after });
    return after !== before;
  };
  const freshDeck = () => {
    const filter = get().filter;
    return filter ? shuffle(filterDeck(deck, filter).map((p) => p.id)) : [];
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
    dealNext: () => {
      const game = get().game;
      const lastDeal = game && game.dealt + 1 >= game.players.length;
      const refill = lastDeal && game.deck.length < PROMPT_CHOICES ? freshDeck() : undefined;
      dispatch({ type: 'dealNext', refill });
    },
    pick: (promptId) => dispatch({ type: 'pick', promptId }),
    place: (playerId, slot) => dispatch({ type: 'place', playerId, slot }),
    unplace: (playerId) => dispatch({ type: 'unplace', playerId }),
    lockIn: () => dispatch({ type: 'lockIn' }),
    reveal: (playerId) => dispatch({ type: 'reveal', playerId }),
    nextRound: () => {
      const game = get().game;
      if (!game) return;
      dispatch({ type: 'nextRound', numbers: dealNumbers(game.players.map((p) => p.id)) });
    },
    quit: () => set({ game: null }),
  };
});
