import { createContext, useContext } from 'react';
import { en, type Messages } from './en';
import type { Lang } from './lang';

export interface LangValue { lang: Lang; t: Messages; setLang(l: Lang): void; frenchEnabled: boolean }

/** Defaults to English, so screens rendered without a LanguageProvider (most tests) read English. */
export const LangContext = createContext<LangValue>({ lang: 'en', t: en, setLang: () => {}, frenchEnabled: false });

/** The active language, its messages, and a setter that remembers the choice. */
export function useLang(): LangValue {
  return useContext(LangContext);
}
