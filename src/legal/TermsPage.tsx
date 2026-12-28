import { FunnelLayout } from '../funnel/FunnelLayout';
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from './terms';

/** Public Terms of Use at /terms (linked from every funnel screen and the email step). */
export function TermsPage() {
  return (
    <FunnelLayout>
      <article className="legal-page">
        <h1>Terms of Use</h1>
        <p className="text-muted">Version {TERMS_VERSION}</p>
        {TERMS_INTRO.map((p) => <p key={p}>{p}</p>)}
        {TERMS_SECTIONS.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
            {s.bullets && <ul>{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
            {s.after?.map((p) => <p key={p}>{p}</p>)}
          </section>
        ))}
      </article>
    </FunnelLayout>
  );
}
