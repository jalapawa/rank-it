import { defaultRng } from './random';
import type { Rng } from './types';

/**
 * Fisher–Yates: walk from the end, swap each item with a random earlier one
 * (or itself). Every ordering is equally likely. Returns a new array.
 */
export function shuffle<T>(items: readonly T[], rng: Rng = defaultRng): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Shuffle again for a fresh pass through the deck, making sure the
 * first card isn't the one that was just shown.
 */
export function reshuffleAvoiding<T>(items: readonly T[], last: T | undefined, rng: Rng = defaultRng): T[] {
  const out = shuffle(items, rng);
  if (out.length > 1 && out[0] === last) {
    const swapWith = 1 + Math.floor(rng() * (out.length - 1));
    out[0] = out[swapWith];
    out[swapWith] = last as T;
  }
  return out;
}
