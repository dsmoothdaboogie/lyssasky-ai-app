import type { LegalSection } from './LegalDocument';
import type { Lang } from '../i18n/lang';

export interface LegalDoc {
  title: string;
  version: string;
  effective: string;
  intro: string[];
  sections: LegalSection[];
}

const BANNER: Record<Lang, string> = {
  en: '> **DRAFT for lawyer review. Not legal advice.** Generated from the copy the site shows (src/legal); edit there, then run `npm run legal:docs`.',
  fr: "> **ÉBAUCHE pour révision juridique. Ceci n'est pas un avis juridique.** Traduction à faire réviser par un traducteur agréé (OTTIAQ). Générée à partir du texte affiché sur le site (src/legal); modifiez-le là, puis lancez `npm run legal:docs`.",
};
const VERSION_LINE: Record<Lang, (v: string, e: string) => string> = {
  en: (v, e) => `_Version ${v} · Effective ${e}_`,
  fr: (v, e) => `_Version ${v} · En vigueur le ${e}_`,
};

/** The lawyer-review Markdown copy of a legal page, generated from the same copy the site renders. */
export function legalMarkdown(d: LegalDoc, lang: Lang = 'en'): string {
  const parts = [`# Lyssasky Room Preview — ${d.title}`, BANNER[lang], VERSION_LINE[lang](d.version, d.effective), ...d.intro];
  for (const s of d.sections) {
    const block = [`## ${s.heading}`, ...(s.paragraphs ?? [])];
    if (s.bullets) block.push(s.bullets.map((b) => `- ${b}`).join('\n'));
    block.push(...(s.after ?? []));
    parts.push(block.join('\n\n'));
  }
  return parts.join('\n\n') + '\n';
}
