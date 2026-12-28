import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { watchLead, apiRegenerate } from '../firebase/api';
import { ensureAnonymousAuth } from '../firebase/client';
import type { Lead } from '../domain/types';
import { useLang } from '../i18n/useLang';

type ViewState = 'waiting' | 'failed';

/**
 * Reached either via router navigation from checkout (in-memory funnel
 * state intact) or after the mock-checkout full-page reload (in-memory
 * state wiped) — so `leadId` is resolved from `useFunnelState()` first,
 * falling back to the `lead` query param.
 *
 * Subscribes to the lead doc in realtime via `watchLead` and reveals the
 * result the moment generation finishes, without polling. The Firebase
 * anonymous-auth session survives the reload but is restored asynchronously,
 * so auth must be confirmed with `ensureAnonymousAuth()` before the
 * `onSnapshot` subscription is opened — otherwise the read can be denied by
 * security rules for a brief window after reload.
 */
export function WaitScreen() {
  const [searchParams] = useSearchParams();
  const { leadId: stateLeadId, setLeadId } = useFunnelState();
  const navigate = useNavigate();
  const { t } = useLang();

  const leadId = stateLeadId ?? searchParams.get('lead');

  const [view, setView] = useState<ViewState>('waiting');
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!leadId) return undefined;

    let unsub: (() => void) | undefined;
    let cancelled = false;

    const handleLead = (lead: Lead | undefined) => {
      if (!mountedRef.current || cancelled) return;
      if (lead?.status === 'generated') {
        setLeadId(leadId);
        navigate(`/result?lead=${leadId}`);
      } else if (lead?.status === 'failed') {
        setView('failed');
      } else {
        setView('waiting');
      }
    };

    (async () => {
      await ensureAnonymousAuth();
      if (cancelled) return;
      unsub = watchLead(leadId, handleLead);
    })();

    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [leadId, navigate, setLeadId]);

  if (!leadId) {
    return (
      <FunnelLayout>
        <section>
          <h1>{t.wait.missingTitle}</h1>
          <p>{t.wait.missingBody}</p>
          <Link to="/" className="btn btn-primary">
            {t.wait.startOver}
          </Link>
        </section>
      </FunnelLayout>
    );
  }

  const handleRetry = async () => {
    setError(null);
    setIsRetrying(true);
    try {
      await apiRegenerate(leadId);
      if (!mountedRef.current) return;
      setView('waiting');
    } catch {
      if (!mountedRef.current) return;
      setError(t.errors.generic);
    } finally {
      if (mountedRef.current) setIsRetrying(false);
    }
  };

  if (view === 'failed') {
    return (
      <FunnelLayout>
        <section>
          <h1>{t.wait.failedTitle}</h1>
          <p>{t.wait.failedBody}</p>
          {error && (
            <p role="alert" style={{ marginTop: 'var(--space-3)' }}>
              {error}
            </p>
          )}
          <Button
            onClick={handleRetry}
            disabled={isRetrying}
            style={{ marginTop: 'var(--space-4)', width: '100%' }}
          >
            {isRetrying ? t.common.justAMoment : t.wait.tryAgain}
          </Button>
        </section>
      </FunnelLayout>
    );
  }

  return (
    <FunnelLayout>
      <section style={{ textAlign: 'center' }}>
        <div className="wait-animation" aria-hidden="true">
          <span className="wait-pulse" />
          <span className="wait-pulse wait-pulse-delay" />
        </div>
        <h1>{t.wait.title}<em>{t.wait.titleEm}</em>…</h1>
        <p role="status" className="text-muted">{t.wait.body}</p>
      </section>
    </FunnelLayout>
  );
}
