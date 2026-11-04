import raw from './deck.en.json';
import type { Prompt } from '../engine/types';

// The JSON is bundled into the app at build time, so this is instant and offline.
export const deck = raw as Prompt[];

export const promptsById = new Map(deck.map((p) => [p.id, p]));
