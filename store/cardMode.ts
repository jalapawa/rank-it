import { create } from 'zustand';

import { deck } from '../content/deck';
import { cardModeReducer, currentPromptId, initialCardMode, isLastCard, type CardModeState } from '../engine/cardMode';
import { filterDeck } from '../engine/deck';
import { reshuffleAvoiding, shuffle } from '../engine/shuffle';
import type { DeckFilter } from '../engine/types';

interface CardModeStore {
  game: CardModeState;
  start: (filter: DeckFilter) => void;
  next: () => void;
}

// The store is the only place that does impure work (randomness), then hands
// the result to the pure reducer inside an action.
export const useCardMode = create<CardModeStore>()((set, get) => ({
  game: initialCardMode,
  start: (filter) => {
    const ids = filterDeck(deck, filter).map((p) => p.id);
    set({ game: cardModeReducer(get().game, { type: 'start', order: shuffle(ids) }) });
  },
  next: () => {
    const game = get().game;
    const reshuffled = isLastCard(game) ? reshuffleAvoiding(game.order, currentPromptId(game)) : undefined;
    set({ game: cardModeReducer(game, { type: 'next', reshuffled }) });
  },
}));
