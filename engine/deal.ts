// Phone-only mode helpers. The full round state machine arrives in Step 2;
// these pieces are here already because they're pure and easy to test.

import { defaultRng } from './random';
import { shuffle } from './shuffle';
import type { Rng } from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const PROMPT_CHOICES = 4;

/**
 * Gives every player (captain included) a unique number from 1 to 10.
 * Shuffle 1..10 and take the first N: repeats are impossible by construction.
 */
export function dealNumbers(playerIds: readonly string[], rng: Rng = defaultRng): Record<string, number> {
  if (playerIds.length < MIN_PLAYERS || playerIds.length > MAX_PLAYERS) {
    throw new RangeError(`Need ${MIN_PLAYERS}–${MAX_PLAYERS} players, got ${playerIds.length}`);
  }
  if (new Set(playerIds).size !== playerIds.length) {
    throw new Error('Player ids must be unique');
  }
  const numbers = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rng).slice(0, playerIds.length);
  const result: Record<string, number> = {};
  playerIds.forEach((id, i) => {
    result[id] = numbers[i];
  });
  return result;
}

/** The captain role moves to the next player in order, wrapping around. */
export function nextCaptainIndex(current: number, playerCount: number): number {
  return (current + 1) % playerCount;
}
