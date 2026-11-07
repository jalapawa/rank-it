import { defaultRng } from './random';
import { shuffle, weightedShuffle } from './shuffle';
import { SUPER_SPICE, type DeckFilter, type Prompt, type Rng, type Spice } from './types';

/**
 * Settings decide which prompts may enter the shuffle at all.
 * Normal levels: everything up to that level (never super wild).
 * Super spicy: spicy, wild and super wild only.
 */
export function filterDeck(prompts: readonly Prompt[], filter: DeckFilter): Prompt[] {
  const allowed =
    filter.maxSpice === SUPER_SPICE ? (s: Spice) => s >= 3 : (s: Spice) => s <= filter.maxSpice && s !== SUPER_SPICE;
  return prompts.filter((p) => allowed(p.spice) && (filter.includeActing || p.kind !== 'act'));
}

/** In super spicy mode, how often each level comes up relative to the others. */
export const SUPER_WEIGHTS: Record<Spice, number> = { 1: 0, 2: 0, 3: 1, 4: 3, 5: 3 };

/**
 * A shuffled deck (prompt ids) for these settings. Normally every order is
 * equally likely; in super spicy mode wild and super wild prompts are pulled
 * towards the front, so spicy ones come up more rarely.
 */
export function buildDeck(prompts: readonly Prompt[], filter: DeckFilter, rng: Rng = defaultRng): string[] {
  const allowed = filterDeck(prompts, filter);
  const ordered =
    filter.maxSpice === SUPER_SPICE ? weightedShuffle(allowed, (p) => SUPER_WEIGHTS[p.spice], rng) : shuffle(allowed, rng);
  return ordered.map((p) => p.id);
}

const KINDS = new Set(['talk', 'act', 'finish']);

/**
 * Checks a deck for mistakes you could make while editing the JSON by hand.
 * Returns a list of human-readable problems; empty means the deck is fine.
 */
export function validateDeck(prompts: readonly unknown[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  prompts.forEach((raw, i) => {
    const p = raw as Partial<Prompt>;
    const where = `entry ${i + 1}${p.id ? ` (${p.id})` : ''}`;
    if (!p.id || typeof p.id !== 'string') problems.push(`${where}: missing id`);
    else if (seen.has(p.id)) problems.push(`${where}: duplicate id`);
    else seen.add(p.id);
    for (const field of ['text', 'low', 'high'] as const) {
      if (typeof p[field] !== 'string' || !(p[field] as string).trim()) problems.push(`${where}: empty ${field}`);
    }
    for (const field of ['lowEasy', 'highEasy'] as const) {
      if (p[field] !== undefined && (typeof p[field] !== 'string' || !(p[field] as string).trim())) {
        problems.push(`${where}: ${field} is empty (leave it out instead)`);
      }
    }
    if (!KINDS.has(p.kind as string)) problems.push(`${where}: kind must be talk, act or finish`);
    if (![1, 2, 3, 4, 5].includes(p.spice as number)) problems.push(`${where}: spice must be 1 to 5`);
  });
  return problems;
}

/** The two scale labels to show: the easy versions when asked for and present, else the normal ones. */
export function scaleLabels(prompt: Prompt, easy: boolean): { low: string; high: string } {
  if (!easy) return { low: prompt.low, high: prompt.high };
  return { low: prompt.lowEasy ?? prompt.low, high: prompt.highEasy ?? prompt.high };
}
