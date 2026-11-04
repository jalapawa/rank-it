// Card mode as a reducer: (state, action) -> next state.
// No randomness in here: shuffled orders arrive inside the actions,
// so the same state + action always gives the same result.

export interface CardModeState {
  /** Prompt ids in the order they'll be shown */
  order: string[];
  /** Index into `order` of the prompt on screen */
  position: number;
}

export type CardModeAction =
  | { type: 'start'; order: string[] }
  /** `reshuffled` is only needed when moving past the last card */
  | { type: 'next'; reshuffled?: string[] };

export const initialCardMode: CardModeState = { order: [], position: 0 };

export function cardModeReducer(state: CardModeState, action: CardModeAction): CardModeState {
  switch (action.type) {
    case 'start':
      return { order: action.order, position: 0 };
    case 'next': {
      if (state.position + 1 < state.order.length) {
        return { ...state, position: state.position + 1 };
      }
      if (action.reshuffled && action.reshuffled.length > 0) {
        return { order: action.reshuffled, position: 0 };
      }
      return { ...state, position: 0 };
    }
  }
}

export const currentPromptId = (s: CardModeState): string | undefined => s.order[s.position];

export const isLastCard = (s: CardModeState): boolean => s.position >= s.order.length - 1;
