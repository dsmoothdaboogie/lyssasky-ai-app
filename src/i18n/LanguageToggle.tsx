import { useLang } from './useLang';
import { useLeadLanguageSync } from './useLeadLanguageSync';
import type { Lang } from './lang';

const OPTIONS: Lang[] = ['en', 'fr'];

/** EN / FR switch in the funnel header. Hidden (and inert) while French is switched off. */
export function LanguageToggle() {
  const { frenchEnabled } = useLang();
  return frenchEnabled ? <ToggleButtons /> : null;
}

function ToggleButtons() {
  const { lang, t } = useLang();
  const onSwitch = useLeadLanguageSync();
  return (
    <div className="lang-toggle" role="group" aria-label={t.layout.langToggleLabel}>
      {OPTIONS.map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => onSwitch(l)} lang={l}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
