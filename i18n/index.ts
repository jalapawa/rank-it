import { useSettings } from '../store/settings';
import { de } from './de';
import { en, type Strings } from './en';
import { es } from './es';
import type { Lang } from './lang';

export type { Strings } from './en';
export { deviceLanguage, LANGUAGES, type Lang } from './lang';

const dictionaries: Record<Lang, Strings> = { en, de, es };

export const stringsFor = (lang: Lang | undefined): Strings => dictionaries[lang ?? 'en'] ?? en;

/**
 * The texts in the language picked in Settings: `const t = useT();` then
 * `t.home.resume` or `t.board.lockInLeft(2)`. Changing the language
 * re-renders every screen that uses it.
 */
export function useT(): Strings {
  return stringsFor(useSettings((s) => s.language));
}
