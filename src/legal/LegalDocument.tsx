import type { ReactNode } from 'react';
import { FunnelLayout } from '../funnel/FunnelLayout';
import { useLang } from '../i18n/useLang';

export interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  after?: string[];
}

interface Props {
  title: string;
  version: string;
  effective: string;
  intro: string[];
  sections: LegalSection[];
}

const LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * Turns `[label](href)` in legal copy into links, so the copy can stay plain
 * strings. Every link opens in a new tab: funnel progress lives in memory and
 * would be lost if the customer navigated away mid-funnel.
 */
function LegalText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const external = m[2].startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' };
    out.push(<a key={m.index} href={m[2]} {...external}>{m[1]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** Shared renderer for the public Terms of Use and Privacy Policy pages. */
export function LegalDocument({ title, version, effective, intro, sections }: Props) {
  const { t } = useLang();
  return (
    <FunnelLayout>
      <article className="legal-page">
        <h1>{title}</h1>
        <p className="text-muted">{t.legal.versionLine(version, effective)}</p>
        {intro.map((p) => <p key={p}><LegalText text={p} /></p>)}
        {sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs?.map((p) => <p key={p}><LegalText text={p} /></p>)}
            {s.bullets && <ul>{s.bullets.map((b) => <li key={b}><LegalText text={b} /></li>)}</ul>}
            {s.after?.map((p) => <p key={p}><LegalText text={p} /></p>)}
          </section>
        ))}
      </article>
    </FunnelLayout>
  );
}
