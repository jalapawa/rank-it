import { create } from 'zustand';

import { deckFor } from '../content/deck';
import { cardModeReducer, currentPromptId, initialCardMode, isLastCard, type CardModeState } from '../engine/cardMode';
import { buildDeck } from '../engine/deck';
import { avoidFirst } from '../engine/shuffle';
import type { DeckFilter } from '../engine/types';

interface CardModeStore {
  game: CardModeState;
  filter: DeckFilter | null;
  start: (filter: DeckFilter) => void;
  next: () => void;
}

// The store is the only place that does impure work (randomness), then hands
// the result to the pure reducer inside an action.
export const useCardMode = create<CardModeStore>()((set, get) => ({
  game: initialCardMode,
  filter: null,
  start: (filter) => {
    set({ filter, game: cardModeReducer(get().game, { type: 'start', order: buildDeck(deckFor(filter.language), filter) }) });
  },
  next: () => {
    const { game, filter } = get();
    // A fresh pass gets a fresh (possibly weighted) shuffle of the same settings.
    const reshuffled =
      isLastCard(game) && filter ? avoidFirst(buildDeck(deckFor(filter.language), filter), currentPromptId(game)) : undefined;
    set({ game: cardModeReducer(game, { type: 'next', reshuffled }) });
  },
}));
