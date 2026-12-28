import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiConfirmPaymentMock, fetchAppConfig } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import { formatPrice } from '../domain/price';
import type { AppConfig } from '../domain/types';
import { useLang } from '../i18n/useLang';

/**
 * Stand-in for Stripe Checkout while Phase 1 runs in mock payment mode.
 * Reached via a full-page redirect from the email step
 * (`window.location.assign`), which reloads the app and wipes in-memory
 * funnel state — so `lead` and `session` are read from the query string,
 * not from `useFunnelState()`. The Firebase anonymous-auth session
 * survives the reload, so the customer can still act on their own lead.
 *
 * "Simulate success" calls the exact same `confirmPaymentMock` cloud
 * function the real Stripe webhook will call in Phase 3, so this
 * exercises the identical server-side payment-confirmed path.
 */
export function MockCheckoutPage() {
  const [searchParams] = useSearchParams();
  const { setLeadId } = useFunnelState();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Defaults first so the card never renders blank; admin settings replace
  // them once loaded (best-effort — a failed fetch keeps the defaults).
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    let cancelled = false;
    fetchAppConfig()
      .then((c) => { if (!cancelled) setConfig(c); })
      .catch(() => { /* keep defaults */ });
    return () => { cancelled = true; };
  }, []);

  const lead = searchParams.get('lead');
  const session = searchParams.get('session');

  if (!lead || !session) {
    return (
      <FunnelLayout>
        <section>
          <h1>{t.checkout.missingTitle}</h1>
          <p>{t.checkout.missingBody}</p>
          <Link to="/" className="btn btn-primary">
            {t.checkout.startOver}
          </Link>
        </section>
      </FunnelLayout>
    );
  }

  const handleSuccess = async () => {
    setError(null);
    setIsConfirming(true);
    try {
      await apiConfirmPaymentMock(lead, session);
      setLeadId(lead);
      navigate(`/wait?lead=${lead}`);
    } catch {
      setError(t.checkout.generic);
      setIsConfirming(false);
    }
  };

  const handleCancel = () => {
    navigate('/email');
  };

  return (
    <FunnelLayout step={6} totalSteps={7}>
      <section>
        <h1>{t.checkout.title}</h1>
        <p className="text-muted" style={{ fontSize: '0.9rem' }}>{t.checkout.mockNote}</p>

        <div className="card" style={{ padding: 'var(--space-4)', marginTop: 'var(--space-4)' }}>
          <p style={{ fontWeight: 600, marginBottom: 'var(--space-2)' }}>{t.checkout.product}</p>
          <p style={{ fontSize: '1.5rem', margin: 0 }}>{formatPrice(config.priceCents, lang)} {config.currency}</p>
          <ul className="text-muted" style={{ marginTop: 'var(--space-2)', paddingLeft: '1.2em' }}>
            {config.passRestyles > 0 && (
              <li>{t.checkout.moreLooks(config.passRestyles)}</li>
            )}
            <li>{t.checkout.days(config.passDays)}</li>
            <li>{t.checkout.chat}</li>
            <li>{t.checkout.discount(config.perkDiscountPct)}</li>
          </ul>
        </div>

        {error && (
          <p role="alert" style={{ marginTop: 'var(--space-3)' }}>
            {error}
          </p>
        )}

        {isConfirming && (
          <p role="status" className="text-muted" style={{ marginTop: 'var(--space-3)' }}>
            {t.checkout.confirming}
          </p>
        )}

        <div style={{ display: 'grid', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
          <Button onClick={handleSuccess} disabled={isConfirming} style={{ width: '100%' }}>
            {isConfirming ? t.common.justAMoment : t.checkout.simulateSuccess}
          </Button>
          <Button
            variant="secondary"
            onClick={handleCancel}
            disabled={isConfirming}
            style={{ width: '100%' }}
          >
            {t.checkout.simulateCancel}
          </Button>
        </div>
        <p className="text-muted" style={{ marginTop: 'var(--space-3)', fontSize: '0.85rem' }}>
          {t.checkout.comeBack}
        </p>
      </section>
    </FunnelLayout>
  );
}
