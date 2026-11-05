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
 * A shuffle where items with a bigger weight tend to come earlier.
 * Each item draws a random key rng^(1/weight) and the deck is sorted by it,
 * highest first (the Efraimidis–Spirakis method). An item with weight 3 is
 * 3 times as likely as one with weight 1 to be picked for any given spot.
 */
export function weightedShuffle<T>(items: readonly T[], weight: (item: T) => number, rng: Rng = defaultRng): T[] {
  return items
    .map((item) => ({ item, key: Math.pow(rng(), 1 / Math.max(weight(item), 1e-6)) }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.item);
}

/** Make sure the first card isn't `last` (so a fresh pass doesn't repeat the card just shown). */
export function avoidFirst<T>(items: readonly T[], last: T | undefined, rng: Rng = defaultRng): T[] {
  const out = items.slice();
  if (out.length > 1 && out[0] === last) {
    const swapWith = 1 + Math.floor(rng() * (out.length - 1));
    out[0] = out[swapWith];
    out[swapWith] = last as T;
  }
  return out;
}

/**
 * Shuffle again for a fresh pass through the deck, making sure the
 * first card isn't the one that was just shown.
 */
export function reshuffleAvoiding<T>(items: readonly T[], last: T | undefined, rng: Rng = defaultRng): T[] {
  return avoidFirst(shuffle(items, rng), last, rng);
}
