import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiSaveIntake } from '../firebase/api';
import { CHALLENGES, MAX_CHALLENGES, MAX_INTAKE_TEXT } from '../domain/intake';
import type { RoomIntake } from '../domain/types';

/**
 * Funnel step 2 (optional): what's hard about the room, what they want to
 * change, and what they love. Feeds Marjorie's room read and the restyle plan,
 * and gives her lead insight. Saved only when something was entered.
 */
export function AboutRoomStep() {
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
        setError("We couldn't save that — please try again, or skip this step.");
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
        <h1>Tell Marjorie about your <em>room</em></h1>
        <p>All optional, and it helps her eye. Skip it if you'd rather just see what she notices.</p>

        <form onSubmit={handleSubmit} noValidate>
          <h2 id="challenge-label">What's the biggest challenge? <span className="text-muted">(pick up to two)</span></h2>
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
                  {c.label}
                </button>
              );
            })}
          </div>

          <label htmlFor="intake-change" style={{ marginTop: 'var(--space-5)', display: 'block' }}>
            What would you like to change?
          </label>
          <textarea
            id="intake-change" rows={3} maxLength={MAX_INTAKE_TEXT} value={change} disabled={saving}
            placeholder="e.g. It feels dark and the sofa blocks the window"
            onChange={(e) => setChange(e.target.value)}
          />

          <label htmlFor="intake-keep" style={{ marginTop: 'var(--space-4)', display: 'block' }}>
            Anything you love and want to keep?
          </label>
          <textarea
            id="intake-keep" rows={2} maxLength={MAX_INTAKE_TEXT} value={keep} disabled={saving}
            placeholder="e.g. My grandmother's armchair"
            onChange={(e) => setKeep(e.target.value)}
          />

          {error && <p role="alert" style={{ marginTop: 'var(--space-2)' }}>{error}</p>}

          <Button type="submit" disabled={saving} style={{ marginTop: 'var(--space-5)', width: '100%' }}>
            {saving ? 'Just a moment…' : 'Continue'}
          </Button>
          <button
            type="button" className="btn btn-secondary" disabled={saving}
            style={{ marginTop: 'var(--space-2)', width: '100%' }}
            onClick={() => navigate('/room-read')}
          >
            Skip for now
          </button>
        </form>
      </section>
    </FunnelLayout>
  );
}
