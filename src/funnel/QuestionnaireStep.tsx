import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { fetchAppConfig, fetchActiveStyles } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import { WallsChoice } from './WallsChoice';
import type { AppConfig, QuestionDef, QuestionnaireAnswers, Style } from '../domain/types';
import { useLang } from '../i18n/useLang';
import { localized } from '../i18n/lang';

/**
 * Funnel step 4: a config-driven questionnaire. The set of questions (and
 * the style gallery's options) come from Firestore (`config/app`, `styles`),
 * falling back to DEFAULT_CONFIG if unseeded, so the flow can change
 * without a redeploy.
 */
export function QuestionnaireStep() {
  const navigate = useNavigate();
  const { answers, mergeAnswers } = useFunnelState();
  const { t, lang } = useLang();
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [styles, setStyles] = useState<Style[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [fetchedConfig, fetchedStyles] = await Promise.all([
          fetchAppConfig(),
          fetchActiveStyles(),
        ]);
        if (cancelled) return;
        setConfig(fetchedConfig);
        setStyles(fetchedStyles);
      } catch {
        if (cancelled) return;
        // Keep the funnel moving even if the read fails — fall back to the
        // baked-in defaults rather than stranding the customer.
        setConfig(DEFAULT_CONFIG);
        setStyles([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const questions = useMemo<QuestionDef[]>(() => {
    if (!config) return [];
    // `keep` is asked on the about-your-room step now.
    return config.questionnaire.filter((q) => q.id !== 'keep').map((q) => {
      const prompt = localized(q.prompt, q.promptFr, lang);
      if (q.id !== 'styleSlug') {
        return {
          ...q,
          prompt,
          options: q.options?.map((o) => ({
            ...o,
            label: localized(o.label, o.labelFr, lang),
            description: o.description === undefined ? undefined : localized(o.description, o.descriptionFr, lang),
          })),
        };
      }
      return {
        ...q,
        prompt,
        options: styles.map((s) => ({
          value: s.slug,
          label: localized(s.name, s.nameFr, lang),
          imageUrl: s.galleryImages[0],
          description: localized(s.description, s.descriptionFr, lang),
        })),
      };
    });
  }, [config, styles, lang]);

  const isComplete = useMemo(() => {
    return questions
      .filter((q) => q.required)
      .every((q) => {
        const value = answers[q.id];
        return typeof value === 'string' && value.trim().length > 0;
      });
  }, [questions, answers]);

  // True while `walls: 'keep'` was set for the customer (a style with no paint), not chosen by them.
  const autoKeep = useRef(false);

  const select = (id: keyof QuestionnaireAnswers, value: string) => {
    if (id === 'styleSlug' && (!answers.walls || answers.walls === 'style' || (answers.walls === 'keep' && autoKeep.current))) {
      // Default to the style's paint; a style with none keeps the walls.
      const hasPaint = (styles.find((s) => s.slug === value)?.paint?.length ?? 0) > 0;
      autoKeep.current = !hasPaint;
      mergeAnswers({ styleSlug: value, walls: hasPaint ? 'style' : 'keep' });
      return;
    }
    mergeAnswers({ [id]: value } as Partial<QuestionnaireAnswers>);
  };

  const chosenStyle = styles.find((s) => s.slug === answers.styleSlug);

  const handleContinue = () => {
    if (!isComplete) return;
    navigate('/email');
  };

  if (loading) {
    return (
      <FunnelLayout step={4} totalSteps={7}>
        <p role="status">{t.questionnaire.loading}</p>
      </FunnelLayout>
    );
  }

  return (
    <FunnelLayout step={4} totalSteps={7}>
      <section>
        <h1>{t.questionnaire.title}<em>{t.questionnaire.titleEm}</em></h1>
        <p>{t.questionnaire.lede}</p>

        {questions.map((q) => (
          <div key={q.id}>
            <QuestionBlock
              question={q}
              value={answers[q.id] ?? ''}
              onSelect={(value) => select(q.id, value)}
            />
            {q.id === 'styleSlug' && chosenStyle && (
              <WallsChoice
                style={{ ...chosenStyle, name: localized(chosenStyle.name, chosenStyle.nameFr, lang) }}
                walls={answers.walls}
                wallColour={answers.wallColour}
                onChange={(walls, wallColour) => { autoKeep.current = false; mergeAnswers({ walls, wallColour }); }}
              />
            )}
          </div>
        ))}

        <Button
          type="button"
          onClick={handleContinue}
          disabled={!isComplete}
          style={{ marginTop: 'var(--space-5)', width: '100%' }}
        >
          {t.common.continue}
        </Button>
      </section>
    </FunnelLayout>
  );
}

function QuestionBlock({
  question,
  value,
  onSelect,
}: {
  question: QuestionDef;
  value: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <h2>{question.prompt}</h2>

      {question.type === 'text' && (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onSelect(e.target.value)}
          aria-label={question.prompt}
        />
      )}

      {question.type === 'single' && (
        <div
          role="group"
          aria-label={question.prompt}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}
        >
          {(question.options ?? []).map((opt) => {
            const selected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={selected}
                onClick={() => onSelect(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'gallery' && (
        <div
          role="group"
          aria-label={question.prompt}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: 'var(--space-3)',
          }}
        >
          {(question.options ?? []).map((opt) => {
            const selected = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className="card card-choice"
                aria-pressed={selected}
                onClick={() => onSelect(opt.value)}
              >
                {opt.imageUrl && (
                  <img
                    src={opt.imageUrl}
                    alt={opt.label}
                    style={{
                      width: '100%',
                      aspectRatio: '4 / 3',
                      objectFit: 'cover',
                      borderRadius: 'var(--radius-sm)',
                      marginBottom: 'var(--space-2)',
                      background: 'var(--color-border)',
                    }}
                  />
                )}
                <strong>{opt.label}</strong>
                {opt.description && (
                  <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                    {opt.description}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
