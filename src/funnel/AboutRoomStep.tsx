import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiSaveIntake } from '../firebase/api';
import { CHALLENGES, MAX_CHALLENGES, MAX_INTAKE_TEXT } from '../domain/intake';
import type { RoomIntake } from '../domain/types';
import { useLang } from '../i18n/useLang';

/**
 * Funnel step 2 (optional): what's hard about the room, what they want to
 * change, and what they love. Feeds Marjorie's room read and the restyle plan,
 * and gives her lead insight. Saved only when something was entered.
 */
export function AboutRoomStep() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { leadId, mergeAnswers } = useFunnelState();
  const [challenges, setChallenges] = useState<string[]>([]);
  const [change, setChange] = useState('');
  const [keep, setKeep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (slug: string) =>
    setChallenges((prev) => (prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const intake: RoomIntake = { challenges };
    if (change.trim()) intake.change = change.trim();
    if (keep.trim()) intake.keep = keep.trim();
    const entered = challenges.length > 0 || intake.change || intake.keep;
    if (entered) {
      if (!leadId) { setError("Something went wrong on our end — please try again in a moment."); return; }
      setSaving(true);
      setError(null);
      try {
        await apiSaveIntake(leadId, intake);
      } catch {
        setError(t.aboutRoom.saveError);
        setSaving(false);
        return;
      }
    }
    // The keep text feeds the image prompt: an emptied field must clear it.
    mergeAnswers({ keep: intake.keep });
    navigate('/room-read');
  };

  return (
    <FunnelLayout step={2} totalSteps={7}>
      <section>
        <h1>{t.aboutRoom.title}<em>{t.aboutRoom.titleEm}</em></h1>
        <p>{t.aboutRoom.lede}</p>

        <form onSubmit={handleSubmit} noValidate>
          <h2 id="challenge-label">{t.aboutRoom.challengeHeading} <span className="text-muted">{t.aboutRoom.pickUpTo}</span></h2>
          <div role="group" aria-labelledby="challenge-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {CHALLENGES.map((c) => {
              const selected = challenges.includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={selected}
                  disabled={saving || (!selected && challenges.length >= MAX_CHALLENGES)}
                  onClick={() => toggle(c.value)}
                >
                  {t.aboutRoom.challenges[c.value]}
                </button>
              );
            })}
          </div>

          <label htmlFor="intake-change" style={{ marginTop: 'var(--space-5)', display: 'block' }}>
            {t.aboutRoom.changeLabel}
          </label>
          <textarea
            id="intake-change" rows={3} maxLength={MAX_INTAKE_TEXT} value={change} disabled={saving}
            placeholder={t.aboutRoom.changePlaceholder}
            onChange={(e) => setChange(e.target.value)}
          />

          <label htmlFor="intake-keep" style={{ marginTop: 'var(--space-4)', display: 'block' }}>
            {t.aboutRoom.keepLabel}
          </label>
          <textarea
            id="intake-keep" rows={2} maxLength={MAX_INTAKE_TEXT} value={keep} disabled={saving}
            placeholder={t.aboutRoom.keepPlaceholder}
            onChange={(e) => setKeep(e.target.value)}
          />

          {error && <p role="alert" style={{ marginTop: 'var(--space-2)' }}>{error}</p>}

          <Button type="submit" disabled={saving} style={{ marginTop: 'var(--space-5)', width: '100%' }}>
            {saving ? t.common.justAMoment : t.common.continue}
          </Button>
          <button
            type="button" className="btn btn-secondary" disabled={saving}
            style={{ marginTop: 'var(--space-2)', width: '100%' }}
            onClick={() => navigate('/room-read')}
          >
            {t.common.skip}
          </button>
        </form>
      </section>
    </FunnelLayout>
  );
}
