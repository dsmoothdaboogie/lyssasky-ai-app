import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiUpdateLeadAnswers, apiStartCheckout } from '../firebase/api';
import { redirectTo } from './redirect';
import { TERMS_VERSION } from '../legal/terms';
import { useLang } from '../i18n/useLang';
import type { QuestionnaireAnswers } from '../domain/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/**
 * Funnel step 5: capture the customer's email before handing off to
 * checkout. Persists the (by-now-complete) questionnaire answers together
 * with the email in one call, then kicks off checkout and redirects.
 *
 * The checkout redirect is a full-page navigation, not a router push —
 * `checkoutUrl` will be a real Stripe URL (external) once Phase 3 lands,
 * so it goes through the mockable `redirectTo` helper rather than
 * `useNavigate`.
 */
export function EmailStep() {
  const { leadId, answers, setEmail } = useFunnelState();
  const { t, lang } = useLang();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [tips, setTips] = useState(false);

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();

    if (!EMAIL_RE.test(trimmed)) {
      setError(t.email.invalid);
      return;
    }

    if (!agreed) {
      setError(t.email.mustAgree);
      return;
    }

    if (!leadId) {
      setError(t.email.generic);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      setEmail(trimmed);
      await apiUpdateLeadAnswers(leadId, answers as QuestionnaireAnswers, trimmed, {
        termsVersion: TERMS_VERSION,
        marketingOptIn: tips,
        termsLang: lang,
        lang,
      });
      const { checkoutUrl } = await apiStartCheckout(leadId);
      redirectTo(checkoutUrl);
    } catch {
      setError(t.email.generic);
      setIsSubmitting(false);
    }
  };

  return (
    <FunnelLayout step={5} totalSteps={7}>
      <section>
        <h1>{t.email.title}<em>{t.email.titleEm}</em>{lang === 'fr' ? '\u00a0?' : '?'}</h1>
        <p>{t.email.lede}</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="email-input">{t.email.label}</label>
          <input
            id="email-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t.email.placeholder}
            value={value}
            onChange={onChange}
            disabled={isSubmitting}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'email-error' : undefined}
          />

          <label className="terms-consent">
            <input
              type="checkbox"
              checked={agreed}
              disabled={isSubmitting}
              onChange={(e) => { setAgreed(e.target.checked); if (error) setError(null); }}
            />
            <span>
              {t.email.agreeStart}
              <a href="/terms" target="_blank" rel="noopener">{t.layout.terms}</a>{t.email.agreeAnd}
              <a href="/privacy" target="_blank" rel="noopener">{t.layout.privacy}</a>{t.email.agreeEnd}
            </span>
          </label>

          <label className="terms-consent">
            <input
              type="checkbox"
              checked={tips}
              disabled={isSubmitting}
              onChange={(e) => setTips(e.target.checked)}
            />
            <span>{t.email.tips}</span>
          </label>

          {error && (
            <p role="alert" id="email-error" style={{ marginTop: 'var(--space-2)' }}>
              {error}
            </p>
          )}

          {isSubmitting && (
            <p role="status" className="text-muted" style={{ marginTop: 'var(--space-2)' }}>
              {t.email.preparing}
            </p>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            style={{ marginTop: 'var(--space-5)', width: '100%' }}
          >
            {isSubmitting ? t.common.justAMoment : t.common.continue}
          </Button>
        </form>
      </section>
    </FunnelLayout>
  );
}
