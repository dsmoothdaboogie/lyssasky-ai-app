import type { ReactNode } from 'react';
import { LanguageToggle } from '../i18n/LanguageToggle';
import { useLang } from '../i18n/useLang';

export interface FunnelLayoutProps {
  children: ReactNode;
  /** 1-indexed current step, e.g. 2 of 4. */
  step?: number;
  totalSteps?: number;
}

/**
 * Branded shell for every funnel screen: wordmark header, an optional
 * brass progress line, and a centered, mobile-first column for content.
 */
export function FunnelLayout({ children, step, totalSteps }: FunnelLayoutProps) {
  const { t } = useLang();
  const showProgress = typeof step === 'number' && typeof totalSteps === 'number' && totalSteps > 0;

  return (
    <div className="funnel-shell">
      <header className="funnel-header">
        <span className="funnel-wordmark">Lyssasky</span>
        {showProgress && (
          <div
            className="funnel-progress"
            role="progressbar"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-label={t.layout.stepOf(step!, totalSteps!)}
          >
            <span
              className="funnel-progress-fill"
              style={{ width: `${(step! / totalSteps!) * 100}%` }}
            />
          </div>
        )}
        <LanguageToggle />
      </header>
      <main className="funnel-main">{children}</main>
      <footer className="funnel-footer">
        {/* New tab: funnel progress lives in memory and would be lost on navigation. */}
        <a href="/terms" target="_blank" rel="noopener">{t.layout.terms}</a>
        <span aria-hidden="true"> · </span>
        <a href="/privacy" target="_blank" rel="noopener">{t.layout.privacy}</a>
      </footer>
    </div>
  );
}
