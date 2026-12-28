import type { LegalSection } from './LegalDocument';

export interface LegalDoc {
  title: string;
  version: string;
  effective: string;
  intro: string[];
  sections: LegalSection[];
}

const BANNER =
  '> **DRAFT for lawyer review. Not legal advice.** Generated from the copy the site shows (src/legal); edit there, then run `npm run legal:docs`.';

/** The lawyer-review Markdown copy of a legal page, generated from the same copy the site renders. */
export function legalMarkdown(d: LegalDoc): string {
  const parts = [`# Lyssasky Room Preview — ${d.title}`, BANNER, `_Version ${d.version} · Effective ${d.effective}_`, ...d.intro];
  for (const s of d.sections) {
    const block = [`## ${s.heading}`, ...(s.paragraphs ?? [])];
    if (s.bullets) block.push(s.bullets.map((b) => `- ${b}`).join('\n'));
    block.push(...(s.after ?? []));
    parts.push(block.join('\n\n'));
  }
  return parts.join('\n\n') + '\n';
}
