// The shapes of the game's data. Everything else builds on these.

export type PromptKind = 'talk' | 'act' | 'finish';

/** 1 = mild, 2 = medium, 3 = spicy, 4 = wild */
export type Spice = 1 | 2 | 3 | 4;

export interface Prompt {
  /** Never changes, even if the text is reworded. Saved games point at this. */
  id: string;
  text: string;
  /** Label for the "1" end of the scale */
  low: string;
  /** Label for the "10" end of the scale */
  high: string;
  kind: PromptKind;
  spice: Spice;
}

/** Which prompts are allowed into a shuffle. */
export interface DeckFilter {
  maxSpice: Spice;
  includeActing: boolean;
}

/** A random number generator returning values in [0, 1). Injectable so tests can be repeatable. */
export type Rng = () => number;
