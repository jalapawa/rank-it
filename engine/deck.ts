import type { DeckFilter, Prompt } from './types';

/** Settings decide which prompts may enter the shuffle at all. */
export function filterDeck(prompts: readonly Prompt[], filter: DeckFilter): Prompt[] {
  return prompts.filter(
    (p) => p.spice <= filter.maxSpice && (filter.includeActing || p.kind !== 'act'),
  );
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
    if (!KINDS.has(p.kind as string)) problems.push(`${where}: kind must be talk, act or finish`);
    if (![1, 2, 3, 4].includes(p.spice as number)) problems.push(`${where}: spice must be 1, 2, 3 or 4`);
  });
  return problems;
}
