import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { apiLogEvent, fetchAppConfig } from '../firebase/api';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import { formatPrice } from '../domain/price';
import type { AppConfig } from '../domain/types';

// One real example: an AI-generated room (not a client's home) and its
// restyle, served from public/ so the page stays self-contained.
const EXAMPLE = { before: '/examples/room-before.jpg', after: '/examples/room-after.jpg' };

const STEPS = ['Share a photo of your room', 'Tell us how you want it to feel', 'See it restyled'];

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

  const price = formatPrice(config.priceCents);

  return (
    <FunnelLayout>
      <section>
        <p className="eyebrow">Room Preview · with Marjorie</p>
        <h1>
          See your room, <em>restyled</em>
        </h1>
        <p className="landing-lede">
          Upload one photo of your space and get a <strong>{price} Room Pass</strong>: see your room
          in {config.passRestyles === 0 ? '1 look' : `up to ${1 + config.passRestyles} looks`} over {config.passDays} days, plus a free chat with Marjorie and {config.perkDiscountPct}% off her services.
          It's a first look — a gentle "here's what's possible," not a finished redesign.
        </p>
      </section>

      <section aria-label="Example restyle" className="landing-hero">
        <BeforeAfterSlider
          beforeSrc={EXAMPLE.before}
          afterSrc={EXAMPLE.after}
          beforeAlt="Example room before"
          afterAlt="Example room after"
          aspectRatio="4 / 5"
          intro
        />
      </section>

      <ol aria-label="How it works" className="steps">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <section>
        <Button arrow onClick={() => navigate('/upload')} style={{ width: '100%' }}>
          Get your Room Pass — {price}
        </Button>
        <p className="reassure">
          No pressure, no judgment — just a warm, honest look at what your room could feel like.
        </p>
      </section>
    </FunnelLayout>
  );
}
