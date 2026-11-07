// Phone-only mode as a state machine.
//
//   pick ──(captain picks)──▶ deal ──(last player dealt)──▶ rank ──(lock in)──▶ reveal
//    ▲  ↺ redraw                                                                 │
//    └───────────────────────────────(next round)─────────────────────────────────┘
//
// Player edits (add, remove, reorder) can happen any time, but are queued and
// only take effect when the next round starts, so a round in progress never
// has someone without a number or a missing slot.
//
// Each action is only accepted in its phase; anything else returns the state
// unchanged. Randomness (shuffled deck, dealt numbers) arrives inside actions,
// so the same state + action always gives the same next state.

import { MAX_PLAYERS, MIN_PLAYERS, PROMPT_CHOICES } from './deal';
import type { Prompt } from './types';

export interface Player {
  id: string;
  name: string;
  color: string;
}

export type Phase = 'pick' | 'deal' | 'rank' | 'reveal';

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
  /** A prompt the captain wrote themselves this round (then promptId is its id), or null */
  customPrompt?: Prompt | null;
  /** slots[i] = player id in slot i (0 = lowest), or null if empty */
  slots: (string | null)[];
  /** Player ids whose card has been flipped */
  revealed: string[];
  /** Edited player list waiting for the next round, or null if unchanged */
  pendingPlayers: Player[] | null;
}

export type RoundAction =
  | { type: 'newGame'; players: Player[]; deck: string[]; numbers: Record<string, number> }
  | { type: 'pick'; promptId: string }
  /** The captain writes their own prompt instead; all 4 offered prompts go back into the deck */
  | { type: 'pickCustom'; text: string; low: string; high: string }
  /** Discard the 4 offered prompts (to the back of the deck) and offer the next 4.
   *  `refill` (a fresh shuffle) is only used if the deck runs too low to offer 4 prompts. */
  | { type: 'redraw'; refill?: string[] }
  | { type: 'dealNext' }
  /** Queue an edited player list (3–10 players) for the next round */
  | { type: 'setPlayers'; players: Player[] }
  | { type: 'place'; playerId: string; slot: number }
  | { type: 'unplace'; playerId: string }
  | { type: 'lockIn' }
  | { type: 'reveal'; playerId: string }
  | { type: 'nextRound'; numbers: Record<string, number>; refill?: string[] };

export function roundReducer(game: PhoneGame | null, action: RoundAction): PhoneGame | null {
  if (action.type === 'newGame') {
    return startRound(
      {
        players: action.players,
        captainIndex: 0,
        round: 1,
        phase: 'pick',
        deck: action.deck,
        numbers: {},
        dealOrder: [],
        dealt: 0,
        choices: [],
        promptId: null,
        customPrompt: null,
        slots: [],
        revealed: [],
        pendingPlayers: null,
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
      // Everyone has seen their number: on to the board.
      return { ...game, dealt, phase: 'rank', slots: game.players.map(() => null) };
    }

    case 'redraw': {
      if (game.phase !== 'pick') return game;
      // The discarded prompts go to the back, so they come round again later.
      return { ...game, ...drawChoices([...game.deck, ...game.choices], action.refill) };
    }

    case 'setPlayers': {
      const ids = action.players.map((p) => p.id);
      if (action.players.length < MIN_PLAYERS || action.players.length > MAX_PLAYERS) return game;
      if (new Set(ids).size !== ids.length) return game;
      const unchanged =
        ids.length === game.players.length &&
        ids.every((id, i) => id === game.players[i].id && action.players[i].name === game.players[i].name);
      return { ...game, pendingPlayers: unchanged ? null : action.players };
    }

    case 'pick': {
      if (game.phase !== 'pick' || !game.choices.includes(action.promptId)) return game;
      const others = game.choices.filter((id) => id !== action.promptId);
      return {
        ...game,
        phase: 'deal', // prompt chosen: now everyone gets their number
        promptId: action.promptId,
        choices: [],
        deck: [...game.deck, ...others], // the 3 not chosen go to the back of the deck
      };
    }

    case 'pickCustom': {
      const [text, low, high] = [action.text.trim(), action.low.trim(), action.high.trim()];
      if (game.phase !== 'pick' || !text || !low || !high) return game;
      const id = `custom-${game.round}`;
      return {
        ...game,
        phase: 'deal',
        promptId: id,
        // Kept in the game itself, so it's saved and resumes like any other prompt.
        customPrompt: { id, text, low, high, kind: 'talk', spice: 1 },
        choices: [],
        deck: [...game.deck, ...game.choices], // none of the 4 was used: all go to the back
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
      if (!canLockIn(game)) return game;
      // Cards left in the tray sit this round out. The placed ones close up
      // to the left (keeping their order), so seat i is simply slot i.
      const placed = placedIds(game);
      const slots = game.slots.map((_, i) => placed[i] ?? null);
      return { ...game, phase: 'reveal', slots };
    }

    case 'reveal': {
      // Left to right only: just the next card in slot order can be flipped.
      if (game.phase !== 'reveal' || game.slots[game.revealed.length] !== action.playerId) return game;
      return { ...game, revealed: [...game.revealed, action.playerId] };
    }

    case 'nextRound': {
      if (game.phase !== 'reveal') return game;
      const players = game.pendingPlayers ?? game.players;
      if (players.some((p) => action.numbers[p.id] === undefined)) return game; // every player needs a number
      return startRound(
        { ...game, players, pendingPlayers: null, captainIndex: nextCaptainIndexIn(game, players), round: game.round + 1 },
        action.numbers,
        action.refill,
      );
    }
  }
  return game;
}

/** Offer the first 4 of the deck, topping it up with `refill` (a fresh shuffle) if it runs short. */
function drawChoices(deck: string[], refill?: string[]): { choices: string[]; deck: string[] } {
  let d = deck;
  if (d.length < PROMPT_CHOICES && refill) d = [...d, ...refill.filter((id) => !d.includes(id))];
  return { choices: d.slice(0, PROMPT_CHOICES), deck: d.slice(PROMPT_CHOICES) };
}

/**
 * Who captains next, given the list the next round will use.
 * The pointer stays on the current captain and moves one step in the new order.
 * If the current captain was removed, whoever now sits in their seat goes next.
 */
function nextCaptainIndexIn(game: PhoneGame, players: Player[]): number {
  const current = game.players[game.captainIndex].id;
  const at = players.findIndex((p) => p.id === current);
  if (at >= 0) return (at + 1) % players.length;
  return game.captainIndex % players.length;
}

/** A fresh round: the captain picks first, so it opens with 4 prompts on offer. */
function startRound(game: PhoneGame, numbers: Record<string, number>, refill?: string[]): PhoneGame {
  const n = game.players.length;
  const dealOrder = Array.from({ length: n }, (_, i) => game.players[(game.captainIndex + i) % n].id);
  return {
    ...game,
    phase: 'pick',
    numbers,
    dealOrder,
    dealt: 0,
    ...drawChoices(game.deck, refill),
    promptId: null,
    customPrompt: null,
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

/** Fewest cards on the board for a ranking to mean anything. */
export const MIN_PLACED = 2;

/** Player ids on the board, left to right (empty slots skipped). */
export const placedIds = (game: PhoneGame): string[] => game.slots.filter((id): id is string => id !== null);

/** Lock-in works with some cards still in the tray (say someone stepped out), as long as 2 are placed. */
export const canLockIn = (game: PhoneGame): boolean => game.phase === 'rank' && placedIds(game).length >= MIN_PLACED;

/** True once every card on the board is face up. */
export const allRevealed = (game: PhoneGame): boolean =>
  game.phase === 'reveal' && game.revealed.length >= placedIds(game).length;

/** Players not yet in a slot, in seating order. */
export const trayPlayers = (game: PhoneGame): Player[] => game.players.filter((p) => !game.slots.includes(p.id));

/** Next round's captain, taking any queued player edits into account. */
export function nextCaptain(game: PhoneGame): Player {
  const players = game.pendingPlayers ?? game.players;
  return players[nextCaptainIndexIn(game, players)];
}

/** Next round's captain if `players` were the new list (for previews while editing). */
export function nextCaptainFor(game: PhoneGame, players: Player[]): Player | undefined {
  if (players.length === 0) return undefined;
  return players[nextCaptainIndexIn(game, players)];
}

/** The player list the next round will use. */
export const upcomingPlayers = (game: PhoneGame): Player[] => game.pendingPlayers ?? game.players;

/**
 * How many slots go in each row: up to 5 in one row, otherwise two rows
 * with the top row taking the extra card when the count is odd.
 */
export function slotRows(count: number): number[] {
  if (count <= 5) return [count];
  return [Math.ceil(count / 2), Math.floor(count / 2)];
}

/** The player whose card is next to flip: cards are revealed left to right, one at a time. */
export function nextToReveal(game: PhoneGame): string | undefined {
  if (game.phase !== 'reveal') return undefined;
  return game.slots[game.revealed.length] ?? undefined;
}

/**
 * Where each card truly belongs: its seat (0 = leftmost) if all the cards on
 * the board were sorted by number. Uses every number, including cards that are
 * still face down, since the app dealt them and knows them.
 */
export function correctSeats(game: PhoneGame): Record<string, number> {
  const placed = placedIds(game);
  const sorted = [...placed].sort((a, b) => game.numbers[a] - game.numbers[b]);
  const seats: Record<string, number> = {};
  sorted.forEach((id, seat) => {
    seats[id] = seat;
  });
  return seats;
}

/**
 * How a card counts as wrong.
 * - `order` (normal): only when the row visibly breaks, see below.
 * - `exact` (heavy drinking): whenever a card isn't in the seat it truly belongs in.
 */
export type WrongRule = 'order' | 'exact';

/** How many seats each revealed card is from where it truly belongs (0 = right seat). */
export function seatsOff(game: PhoneGame): Record<string, number> {
  const seats = correctSeats(game);
  const off: Record<string, number> = {};
  game.slots.slice(0, game.revealed.length).forEach((id, i) => {
    if (id) off[id] = Math.abs(i - seats[id]);
  });
  return off;
}

/**
 * Which revealed cards are wrong, in the order they were marked.
 *
 * Rule `order`: cards are flipped left to right. Whenever a card comes out
 * lower than the card before it, the order is broken, and the blame goes to
 * whichever of the two sits further from where it truly belongs (see
 * correctSeats). On a tie, the newly flipped card is wrong. So the previous
 * card can turn wrong after the fact, when the next one is flipped.
 * E.g. 2, 9, 5, 7 sorted is 2, 5, 7, 9: when 5 is flipped (lower than 9),
 * 9 is two seats from home and 5 only one, so 9 is wrong.
 *
 * Rule `exact`: every revealed card that isn't in its true seat is wrong.
 * E.g. 2, 9, 5, 7: 9, 5 and 7 are all wrong; only the 2 is home.
 */
export function wrongCards(game: PhoneGame, rule: WrongRule = 'order'): string[] {
  const off = seatsOff(game);
  const idAt = (i: number) => game.slots[i] as string;
  if (rule === 'exact') return game.slots.slice(0, game.revealed.length).filter((id): id is string => !!id && off[id] > 0);

  const wrong: string[] = [];
  for (let i = 1; i < game.revealed.length; i++) {
    if (game.numbers[idAt(i)] >= game.numbers[idAt(i - 1)]) continue; // still in order
    const blamed = off[idAt(i)] >= off[idAt(i - 1)] ? i : i - 1;
    if (!wrong.includes(idAt(blamed))) wrong.push(idAt(blamed));
  }
  return wrong;
}

/**
 * Drinking mode: sips owed this round, per player id.
 *
 * Rule `order`: each wrong card's player drinks 1, and the captain drinks 1 per
 * wrong card. If the captain's own card is wrong, that counts once, not twice.
 *
 * Rule `exact` (heavy): each wrong player drinks as many sips as seats they're
 * off by. The captain drinks 1 per other wrong player, plus their own seats off.
 */
export function roundSips(game: PhoneGame, rule: WrongRule = 'order'): Record<string, number> {
  const wrong = wrongCards(game, rule);
  if (wrong.length === 0) return {};
  const cap = captain(game).id;
  const off = seatsOff(game);
  const sips: Record<string, number> = {};
  for (const id of wrong) if (id !== cap) sips[id] = rule === 'exact' ? off[id] : 1;
  const others = wrong.filter((id) => id !== cap).length;
  const own = wrong.includes(cap) ? (rule === 'exact' ? off[cap] : 1) : 0;
  sips[cap] = others + own;
  return sips;
}

/**
 * Everything the captain owes or wins at the end of a round.
 *
 * Heavy drinking (rule `exact`) adds two endings once every card is face up:
 * - every card on the board is wrong: instead of sips, the captain chugs a glass;
 * - every card is right: the captain hands out 1 sip per player on the board.
 */
export interface RoundDrinks {
  /** Sips per player id (the captain left out if they chug) */
  sips: Record<string, number>;
  /** Player id of a captain who has to chug, or null */
  chug: string | null;
  /** Sips the captain gets to hand out to anyone, or 0 */
  gives: number;
}

export function roundDrinks(game: PhoneGame, rule: WrongRule = 'order'): RoundDrinks {
  const sips = roundSips(game, rule);
  if (rule !== 'exact' || !allRevealed(game)) return { sips, chug: null, gives: 0 };
  const cap = captain(game).id;
  const onBoard = placedIds(game).length;
  const wrong = wrongCards(game, rule).length;
  if (wrong === onBoard) {
    const { [cap]: _skipped, ...rest } = sips;
    return { sips: rest, chug: cap, gives: 0 };
  }
  if (wrong === 0) return { sips, chug: null, gives: onBoard };
  return { sips, chug: null, gives: 0 };
}
