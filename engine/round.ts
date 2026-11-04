// Phone-only mode as a state machine.
//
//   deal ──(last player dealt)──▶ pick ──(captain picks)──▶ rank ──(lock in)──▶ reveal
//    ▲                                                                           │
//    └───────────────────────────────(next round)─────────────────────────────────┘
//
// Each action is only accepted in its phase; anything else returns the state
// unchanged. Randomness (shuffled deck, dealt numbers) arrives inside actions,
// so the same state + action always gives the same next state.

import { PROMPT_CHOICES } from './deal';

export interface Player {
  id: string;
  name: string;
  color: string;
}

export type Phase = 'deal' | 'pick' | 'rank' | 'reveal';

export interface PhoneGame {
  players: Player[];
  /** Index into `players` of this round's captain */
  captainIndex: number;
  /** 1-based round counter */
  round: number;
  phase: Phase;
  /** Prompt ids still to come, in order */
  deck: string[];
  /** Secret number per player id (captain included) */
  numbers: Record<string, number>;
  /** Player ids in the order the phone is passed around for dealing (captain first) */
  dealOrder: string[];
  /** How many players have seen their number this round */
  dealt: number;
  /** The prompts the captain chooses from */
  choices: string[];
  promptId: string | null;
  /** slots[i] = player id in slot i (0 = lowest), or null if empty */
  slots: (string | null)[];
  /** Player ids whose card has been flipped */
  revealed: string[];
}

export type RoundAction =
  | { type: 'newGame'; players: Player[]; deck: string[]; numbers: Record<string, number> }
  /** `refill` (a fresh shuffle) is only used if the deck runs too low to offer 4 prompts */
  | { type: 'dealNext'; refill?: string[] }
  | { type: 'pick'; promptId: string }
  | { type: 'place'; playerId: string; slot: number }
  | { type: 'unplace'; playerId: string }
  | { type: 'lockIn' }
  | { type: 'reveal'; playerId: string }
  | { type: 'nextRound'; numbers: Record<string, number> };

export function roundReducer(game: PhoneGame | null, action: RoundAction): PhoneGame | null {
  if (action.type === 'newGame') {
    return startRound(
      {
        players: action.players,
        captainIndex: 0,
        round: 1,
        phase: 'deal',
        deck: action.deck,
        numbers: {},
        dealOrder: [],
        dealt: 0,
        choices: [],
        promptId: null,
        slots: [],
        revealed: [],
      },
      action.numbers,
    );
  }
  if (!game) return game;

  switch (action.type) {
    case 'dealNext': {
      if (game.phase !== 'deal') return game;
      const dealt = game.dealt + 1;
      if (dealt < game.players.length) return { ...game, dealt };
      // Everyone has seen their number: draw the captain's choices.
      let deck = game.deck;
      if (deck.length < PROMPT_CHOICES && action.refill) {
        deck = [...deck, ...action.refill.filter((id) => !deck.includes(id))];
      }
      return {
        ...game,
        dealt,
        phase: 'pick',
        choices: deck.slice(0, PROMPT_CHOICES),
        deck: deck.slice(PROMPT_CHOICES),
      };
    }

    case 'pick': {
      if (game.phase !== 'pick' || !game.choices.includes(action.promptId)) return game;
      const others = game.choices.filter((id) => id !== action.promptId);
      return {
        ...game,
        phase: 'rank',
        promptId: action.promptId,
        choices: [],
        deck: [...game.deck, ...others], // the 3 not chosen go to the back of the deck
        slots: game.players.map(() => null),
      };
    }

    case 'place': {
      if (game.phase !== 'rank' || !isPlayer(game, action.playerId)) return game;
      if (action.slot < 0 || action.slot >= game.slots.length) return game;
      const slots = [...game.slots];
      const from = slots.indexOf(action.playerId);
      const occupant = slots[action.slot];
      if (from === action.slot) return game;
      if (from >= 0) slots[from] = occupant; // swap (or leave empty if target was empty)
      // dragged from the tray onto a filled slot: the occupant goes back to the tray
      slots[action.slot] = action.playerId;
      return { ...game, slots };
    }

    case 'unplace': {
      if (game.phase !== 'rank') return game;
      const from = game.slots.indexOf(action.playerId);
      if (from < 0) return game;
      const slots = [...game.slots];
      slots[from] = null;
      return { ...game, slots };
    }

    case 'lockIn': {
      if (game.phase !== 'rank' || !allPlaced(game)) return game;
      return { ...game, phase: 'reveal' };
    }

    case 'reveal': {
      if (game.phase !== 'reveal' || !isPlayer(game, action.playerId)) return game;
      if (game.revealed.includes(action.playerId)) return game;
      return { ...game, revealed: [...game.revealed, action.playerId] };
    }

    case 'nextRound': {
      if (game.phase !== 'reveal') return game;
      return startRound(
        { ...game, captainIndex: (game.captainIndex + 1) % game.players.length, round: game.round + 1 },
        action.numbers,
      );
    }
  }
  return game;
}

function startRound(game: PhoneGame, numbers: Record<string, number>): PhoneGame {
  const n = game.players.length;
  const dealOrder = Array.from({ length: n }, (_, i) => game.players[(game.captainIndex + i) % n].id);
  return {
    ...game,
    phase: 'deal',
    numbers,
    dealOrder,
    dealt: 0,
    choices: [],
    promptId: null,
    slots: [],
    revealed: [],
  };
}

const isPlayer = (game: PhoneGame, id: string) => game.players.some((p) => p.id === id);

// ---- Selectors: read-only questions the screens ask about the state ----

export const captain = (game: PhoneGame): Player => game.players[game.captainIndex];

/** The player who should be holding the phone right now during dealing. */
export function currentDealPlayer(game: PhoneGame): Player | undefined {
  const id = game.dealOrder[game.dealt];
  return game.players.find((p) => p.id === id);
}

export const allPlaced = (game: PhoneGame): boolean => game.slots.length > 0 && game.slots.every((s) => s !== null);

/** Players not yet in a slot, in seating order. */
export const trayPlayers = (game: PhoneGame): Player[] => game.players.filter((p) => !game.slots.includes(p.id));

export const nextCaptain = (game: PhoneGame): Player => game.players[(game.captainIndex + 1) % game.players.length];

/**
 * How many slots go in each row: up to 5 in one row, otherwise two rows
 * with the top row taking the extra card when the count is odd.
 */
export function slotRows(count: number): number[] {
  if (count <= 5) return [count];
  return [Math.ceil(count / 2), Math.floor(count / 2)];
}
