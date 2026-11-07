import type { PhoneGame } from '../engine/round';
import type { Prompt } from '../engine/types';
import type { Lang } from '../i18n/lang';
import de from './deck.de.json';
import en from './deck.en.json';
import es from './deck.es.json';

// One deck per language, written for that language rather than translated,
// so the counts differ a little. Ids are unique across all of them
// (p… English, d… German, e… Spanish), so one lookup finds any prompt, and a
// saved game still shows its prompts even if the language setting changed.
// The JSON is bundled into the app at build time, so this is instant and offline.
export const decks: Record<Lang, Prompt[]> = {
  en: en as Prompt[],
  de: de as Prompt[],
  es: es as Prompt[],
};

/** The deck for a language, falling back to English. */
export const deckFor = (language: string | undefined): Prompt[] => decks[language as Lang] ?? decks.en;

export const promptsById = new Map(Object.values(decks).flatMap((d) => d.map((p) => [p.id, p] as const)));

/** This round's prompt: the captain's own if they wrote one, otherwise the one picked from the deck. */
export function roundPrompt(game: PhoneGame): Prompt | undefined {
  if (game.customPrompt) return game.customPrompt;
  return game.promptId ? promptsById.get(game.promptId) : undefined;
}
