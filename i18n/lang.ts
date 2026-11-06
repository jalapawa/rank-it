// Kept apart from i18n/index.ts (which reads the settings store), so the
// settings store can import this without an import cycle.

/** The languages the app (and its decks) come in. */
export type Lang = 'en' | 'de' | 'es';
export const LANGUAGES: Lang[] = ['en', 'de', 'es'];

/** The phone's own language if we have it, otherwise English. Used as the first-run default. */
export function deviceLanguage(): Lang {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
    return LANGUAGES.find((l) => locale.startsWith(l)) ?? 'en';
  } catch {
    return 'en';
  }
}
