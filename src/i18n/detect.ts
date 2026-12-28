import type { Lang } from './lang';

export interface DetectInput {
  search: string;
  stored: string | null;
  previewStored: string | null;
  navigatorLanguages: readonly string[];
  frenchEnabled: boolean;
}

/**
 * Picks the starting language. With French switched off it is always English,
 * except in a proofreading preview (?preview=fr, remembered for the session),
 * where French is the default but the toggle and ?lang= still apply.
 */
export function detectLang(i: DetectInput): { lang: Lang; preview: boolean } {
  const params = new URLSearchParams(i.search);
  const preview = params.get('preview') === 'fr' || i.previewStored === 'fr';
  if (!i.frenchEnabled && !preview) return { lang: 'en', preview: false };
  const pick = (v: string | null): Lang | null => (v === 'fr' || v === 'en' ? v : null);
  const fromBrowser: Lang = i.navigatorLanguages[0]?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
  const lang = pick(params.get('lang')) ?? pick(i.stored) ?? (preview ? 'fr' : fromBrowser);
  return { lang, preview };
}
