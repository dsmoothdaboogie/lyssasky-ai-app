import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiGetRoomRead } from '../firebase/api';
import type { RoomReadNote } from '../domain/types';
import { useLang } from '../i18n/useLang';
import type { Lang } from '../i18n/lang';

type State = { kind: 'loading' } | { kind: 'ready'; notes: RoomReadNote[]; notesDisplay?: RoomReadNote[] } | { kind: 'failed' };

/** French notes on a French screen when the AI gave them; otherwise the English. */
function displayNotes(s: { notes: RoomReadNote[]; notesDisplay?: RoomReadNote[] }, lang: Lang): RoomReadNote[] {
  return lang === 'fr' && s.notesDisplay?.length ? s.notesDisplay : s.notes;
}

/**
 * Funnel step 3: "What we notice" — three free, rules-based notes on
 * the customer's own photo, before the email ask. Any failure (cap, timeout,
 * model error) falls through to choosing a style; the funnel never stalls here.
 */
export function RoomReadStep() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const { leadId } = useFunnelState();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!leadId) return;
    let live = true;
    void (async () => {
      try {
        const r = await apiGetRoomRead(leadId);
        if (live) setState({ kind: 'ready', notes: r.notes, notesDisplay: r.notesDisplay });
      } catch {
        if (live) setState({ kind: 'failed' });
      }
    })();
    return () => { live = false; };
  }, [leadId]);

  if (!leadId) return <Navigate to="/upload" replace />;

  const next = (
    <Button arrow onClick={() => navigate('/questionnaire')} style={{ marginTop: 'var(--space-5)', width: '100%' }}>
      {t.roomRead.next}
    </Button>
  );

  return (
    <FunnelLayout step={3} totalSteps={7}>
      {state.kind === 'loading' && (
        <section className="room-read-loading">
          <div className="wait-pulse" aria-hidden="true" />
          <p role="status">{t.roomRead.loading}</p>
        </section>
      )}
      {state.kind === 'ready' && (
        <section>
          <h1>{t.roomRead.title}<em>{t.roomRead.titleEm}</em></h1>
          <p>{t.roomRead.lede}</p>
          <ol className="room-read-notes">
            {displayNotes(state, lang).map((n) => (
              <li key={n.title} className="card">
                <strong>{n.title}</strong>
                <p>{n.detail}</p>
              </li>
            ))}
          </ol>
          <p className="text-muted ai-caption">{t.roomRead.caption}</p>
          {next}
        </section>
      )}
      {state.kind === 'failed' && (
        <section>
          <p>{t.roomRead.failed}</p>
          {next}
        </section>
      )}
    </FunnelLayout>
  );
}
