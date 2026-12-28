import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { contentReviewSheet } from './contentReviewSheet';
import { EMAIL_MESSAGES } from '../email/messages';
import { STYLES } from '../seed/styles.data';
import { DEFAULT_CONFIG } from '../../../src/config/defaultConfig';
import { MOCK_NOTES_FR } from '../../../src/domain/roomRead';

const vis = (s: string) => s.replace(/\u00a0/g, '⍽');

describe('contentReviewSheet', () => {
  const sheet = contentReviewSheet();

  it('includes the French emails', () => {
    expect(sheet).toContain(`| \`email.resultReadySubject\` | ${EMAIL_MESSAGES.en.resultReadySubject} | ${vis(EMAIL_MESSAGES.fr.resultReadySubject)} |`);
    expect(sheet).toContain('`email.restylesLeft`');
  });

  it('includes the French walls line for a custom colour and every style', () => {
    expect(sheet).toContain(vis('Repeindre les murs dans la couleur que vous avez choisie\u00a0: «\u00a0{a}\u00a0».'));
    for (const s of STYLES) expect(sheet).toContain(`\`walls.${s.slug}\``);
    expect(sheet).toContain('Repeindre les murs en ');
  });

  it('includes every style name and description, and every paint description', () => {
    for (const s of STYLES) {
      expect(sheet).toContain(`| \`style.${s.slug}.name\` | ${s.name} | ${s.nameFr} |`);
      expect(sheet).toContain(`\`style.${s.slug}.description\``);
      for (const p of s.paint ?? []) expect(sheet).toContain(vis(p.descriptionFr ?? '§missing§'));
    }
  });

  it('includes the questionnaire prompts and options', () => {
    for (const q of DEFAULT_CONFIG.questionnaire) {
      if (q.promptFr) expect(sheet).toContain(`\`questionnaire.${q.id}.prompt\``);
      for (const o of q.options ?? []) if (o.labelFr) expect(sheet).toContain(`\`questionnaire.${q.id}.${o.value}.label\``);
    }
  });

  it('includes the demo room notes', () => {
    for (const n of MOCK_NOTES_FR) expect(sheet).toContain(vis(n.title));
  });

  it('docs/i18n/fr-review-content.md matches the sources (run npm run i18n:review)', () => {
    expect(readFileSync(resolve(__dirname, '../../../docs/i18n/fr-review-content.md'), 'utf8')).toBe(sheet);
  });
});
