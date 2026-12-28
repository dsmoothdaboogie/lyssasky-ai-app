import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { fetchAppConfig } from '../firebase/api';
import { detectLang } from './detect';
import { en, type Messages } from './en';
import { fr } from './fr';
import type { Lang } from './lang';
import { LangContext } from './useLang';

const STORED_KEY = 'lyssasky.lang';
const PREVIEW_KEY = 'lyssasky.previewLang';
const MESSAGES: Record<Lang, Messages> = { en, fr };


function read(store: Storage, key: string): string | null {
  try { return store.getItem(key); } catch { return null; }
}
function write(store: Storage, key: string, value: string) {
  try { store.setItem(key, value); } catch { /* private mode: choice lasts for the page only */ }
}

function detect(frenchEnabled: boolean) {
  return detectLang({
    search: window.location.search,
    stored: read(localStorage, STORED_KEY),
    previewStored: read(sessionStorage, PREVIEW_KEY),
    navigatorLanguages: navigator.languages ?? [navigator.language],
    frenchEnabled,
  });
}

/**
 * Customer-facing language. French is gated by config.featureFlags.french;
 * `forceLang` (tests) skips detection and config entirely.
 */
export function LanguageProvider({ children, forceLang }: { children: ReactNode; forceLang?: Lang }) {
  const [initial] = useState(() => (forceLang ? { lang: forceLang, preview: false } : detect(false)));
  const [lang, setLangState] = useState<Lang>(initial.lang);
  const [flagOn, setFlagOn] = useState(false);
  const frenchEnabled = Boolean(forceLang) || flagOn || initial.preview;

  useEffect(() => {
    if (initial.preview) write(sessionStorage, PREVIEW_KEY, 'fr');
  }, [initial.preview]);

  useEffect(() => {
    if (forceLang) return;
    let live = true;
    fetchAppConfig()
      .then((c) => {
        if (!live) return;
        const on = c.featureFlags?.french === true;
        setFlagOn(on);
        setLangState(detect(on).lang);
      })
      .catch(() => { /* config unreachable: stay as detected */ });
    return () => { live = false; };
  }, [forceLang]);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    write(localStorage, STORED_KEY, l);
  }, []);

  const value = useMemo(() => ({ lang, t: MESSAGES[lang], setLang, frenchEnabled }), [lang, setLang, frenchEnabled]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
