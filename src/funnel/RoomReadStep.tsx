import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiGetRoomRead } from '../firebase/api';
import type { RoomReadNote } from '../domain/types';

type State = { kind: 'loading' } | { kind: 'ready'; notes: RoomReadNote[] } | { kind: 'failed' };

/**
 * Funnel step 3: "What we notice" — three free, rules-based notes on
 * the customer's own photo, before the email ask. Any failure (cap, timeout,
 * model error) falls through to choosing a style; the funnel never stalls here.
 */
export function RoomReadStep() {
  const navigate = useNavigate();
  const { leadId } = useFunnelState();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!leadId) return;
    let live = true;
    void (async () => {
      try {
        const r = await apiGetRoomRead(leadId);
        if (live) setState({ kind: 'ready', notes: r.notes });
      } catch {
        if (live) setState({ kind: 'failed' });
      }
    })();
    return () => { live = false; };
  }, [leadId]);

  if (!leadId) return <Navigate to="/upload" replace />;

  const next = (
    <Button arrow onClick={() => navigate('/questionnaire')} style={{ marginTop: 'var(--space-5)', width: '100%' }}>
      Choose your style
    </Button>
  );

  return (
    <FunnelLayout step={3} totalSteps={7}>
      {state.kind === 'loading' && (
        <section className="room-read-loading">
          <div className="wait-pulse" aria-hidden="true" />
          <p role="status">Looking at your room…</p>
        </section>
      )}
      {state.kind === 'ready' && (
        <section>
          <h1>What we <em>notice</em></h1>
          <p>Before any restyle, here's what a stylist would change first in your room.</p>
          <ol className="room-read-notes">
            {state.notes.map((n) => (
              <li key={n.title} className="card">
                <strong>{n.title}</strong>
                <p>{n.detail}</p>
              </li>
            ))}
          </ol>
          <p className="text-muted ai-caption">AI notes based on Marjorie's design rules. Marjorie hasn't reviewed them — for inspiration, not professional advice.</p>
          {next}
        </section>
      )}
      {state.kind === 'failed' && (
        <section>
          <p>We couldn't read your room just now — no problem, let's choose your style.</p>
          {next}
        </section>
      )}
    </FunnelLayout>
  );
}
