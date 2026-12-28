import { describe, it, expect } from 'vitest';
import type { LegalSection } from './LegalDocument';
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_VERSION } from './terms';
import { TERMS_INTRO_FR, TERMS_SECTIONS_FR, TERMS_VERSION_FR } from './terms.fr';
import { PRIVACY_INTRO, PRIVACY_SECTIONS, PRIVACY_VERSION } from './privacy';
import { PRIVACY_INTRO_FR, PRIVACY_SECTIONS_FR, PRIVACY_VERSION_FR } from './privacy.fr';

const shape = (sections: LegalSection[]) =>
  sections.map((s) => ({ p: s.paragraphs?.length ?? 0, b: s.bullets?.length ?? 0, a: s.after?.length ?? 0 }));
const hrefs = (intro: string[], sections: LegalSection[]) => {
  const text = [...intro, ...sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? []), ...(s.after ?? [])])].join('\n');
  return new Set([...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]));
};
const numbers = (sections: LegalSection[]) => sections.map((s) => s.heading.match(/^\d+\./)?.[0]);

describe('French legal copy matches the English', () => {
  it('French terms have the same number of sections and bullets as English', () => {
    expect(shape(TERMS_SECTIONS_FR)).toEqual(shape(TERMS_SECTIONS));
    expect(TERMS_INTRO_FR).toHaveLength(TERMS_INTRO.length);
    expect(numbers(TERMS_SECTIONS_FR)).toEqual(numbers(TERMS_SECTIONS));
  });

  it('same for privacy', () => {
    expect(shape(PRIVACY_SECTIONS_FR)).toEqual(shape(PRIVACY_SECTIONS));
    expect(PRIVACY_INTRO_FR).toHaveLength(PRIVACY_INTRO.length);
    expect(numbers(PRIVACY_SECTIONS_FR)).toEqual(numbers(PRIVACY_SECTIONS));
  });

  it('French versions equal English versions', () => {
    expect(TERMS_VERSION_FR).toBe(TERMS_VERSION);
    expect(PRIVACY_VERSION_FR).toBe(PRIVACY_VERSION);
  });

  it('every [label](href) link target in English appears in French', () => {
    for (const h of hrefs(TERMS_INTRO, TERMS_SECTIONS)) expect(hrefs(TERMS_INTRO_FR, TERMS_SECTIONS_FR)).toContain(h);
    for (const h of hrefs(PRIVACY_INTRO, PRIVACY_SECTIONS)) expect(hrefs(PRIVACY_INTRO_FR, PRIVACY_SECTIONS_FR)).toContain(h);
  });

  it('the key promises carry over: $50 cap, 18+, Ontario, 30 days, Montréal', () => {
    const terms = JSON.stringify([TERMS_INTRO_FR, TERMS_SECTIONS_FR]);
    expect(terms).toMatch(/50\u00a0\$/);
    expect(terms).toMatch(/18\u00a0ans/);
    expect(terms).toMatch(/Ontario/);
    const privacy = JSON.stringify([PRIVACY_INTRO_FR, PRIVACY_SECTIONS_FR]);
    expect(privacy).toMatch(/30\u00a0jours/);
    expect(privacy).toMatch(/Montréal/);
  });
});
