import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { apiLogEvent, fetchAppConfig } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import { formatPrice } from '../domain/price';
import type { AppConfig } from '../domain/types';
import { useLang } from '../i18n/useLang';

// One real example: an AI-generated room (not a client's home) and its
// restyle, served from public/ so the page stays self-contained.
const EXAMPLE = { before: '/examples/room-before.jpg', after: '/examples/room-after.jpg' };


/**
 * Funnel entry point. Sets the warm, no-pressure tone, shows one example
 * restyle as a before/after slider, and hands off to the upload step for a
 * Room Pass purchase.
 */
export function LandingPage() {
  const navigate = useNavigate();
  // Start from the defaults so the first render already shows real copy;
  // admin-edited pass settings replace them once loaded (best-effort).
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    apiLogEvent('page_view');
    let cancelled = false;
    fetchAppConfig()
      .then((c) => { if (!cancelled) setConfig(c); })
      .catch(() => { /* keep defaults */ });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { t, lang } = useLang();
  const price = formatPrice(config.priceCents, lang);
  const looks = config.passRestyles === 0 ? 1 : 1 + config.passRestyles;

  return (
    <FunnelLayout>
      <section>
        <p className="eyebrow">{t.landing.eyebrow}</p>
        <h1>
          {t.landing.title}<em>{t.landing.titleEm}</em>
        </h1>
        <p className="landing-lede">
          {t.landing.ledeStart}<strong>{t.landing.pass(price)}</strong>
          {t.landing.ledeRest(looks, config.passDays, config.perkDiscountPct)}
        </p>
      </section>

      <section aria-label={t.landing.exampleLabel} className="landing-hero">
        <BeforeAfterSlider
          beforeSrc={EXAMPLE.before}
          afterSrc={EXAMPLE.after}
          beforeAlt={t.landing.beforeAlt}
          afterAlt={t.landing.afterAlt}
          aspectRatio="4 / 5"
          intro
        />
      </section>

      <ol aria-label={t.landing.howItWorks} className="steps">
        {t.landing.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <section>
        <Button arrow onClick={() => navigate('/upload')} style={{ width: '100%' }}>
          {t.landing.cta(price)}
        </Button>
        <p className="reassure">
          {t.landing.reassure}
        </p>
      </section>
    </FunnelLayout>
  );
}
