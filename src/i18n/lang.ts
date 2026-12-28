/** The two languages the customer-facing app speaks. Stored codes and slugs stay English. */
export type Lang = 'en' | 'fr';

export const LOCALE: Record<Lang, string> = { en: 'en-CA', fr: 'fr-CA' };

/** Anything that isn't exactly 'fr' is English (safe for untrusted callable input). */
export function parseLang(v: unknown): Lang {
  return v === 'fr' ? 'fr' : 'en';
}

/** Admin-edited content: the French field when we're in French and it has text, else the English. */
export function localized(en: string, fr: string | undefined, lang: Lang): string {
  return lang === 'fr' && fr?.trim() ? fr : en;
}
