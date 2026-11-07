import { scaleLabels } from '../engine/deck';
import type { Prompt } from '../engine/types';
import { useSettings } from '../store/settings';

/**
 * The scale labels to show for a prompt, following the "Easy scale" setting:
 * plain-language labels where the card has them, the normal ones otherwise.
 */
export function useScale(prompt: Prompt | undefined): { low: string; high: string } {
  const easy = useSettings((s) => s.easyScale);
  return prompt ? scaleLabels(prompt, easy) : { low: '', high: '' };
}
