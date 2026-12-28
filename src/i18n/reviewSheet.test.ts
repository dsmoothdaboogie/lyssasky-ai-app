import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { reviewSheet } from './reviewSheet';
import { en } from './en';
import { fr } from './fr';

function leafCount(o: Record<string, unknown>): number {
  return Object.values(o).reduce<number>((n, v) => n + (v && typeof v === 'object' ? leafCount(v as Record<string, unknown>) : 1), 0);
}

describe('reviewSheet', () => {
  it('has a row for every leaf key', () => {
    const sheet = reviewSheet(en, fr);
    expect(sheet).toContain('| Key | English | Français |');
    const rows = sheet.split('\n').filter((l) => l.startsWith('| `'));
    expect(rows).toHaveLength(leafCount(en));
    expect(sheet).toContain('| `common.continue` | Continue | Continuer |');
    expect(sheet).toContain('`booking.interests.chat`');
  });

  it('shows function messages with placeholders', () => {
    const sheet = reviewSheet(en, fr);
    expect(sheet).toContain('| `layout.stepOf` | Step {a} of {b} | Étape {a} sur {b} |');
  });

  it('escapes pipes and keeps no-break spaces visible', () => {
    const sheet = reviewSheet({ ...en, common: { ...en.common, skip: 'a | b' } }, { ...fr, common: { ...fr.common, skip: 'x\u00a0: y' } });
    expect(sheet).toContain('a \\| b');
    expect(sheet).toContain('x⍽: y');
  });

  it('docs/i18n/fr-review.md matches the dictionary (run npm run i18n:review)', () => {
    expect(readFileSync(resolve(__dirname, '../../docs/i18n/fr-review.md'), 'utf8')).toBe(reviewSheet(en, fr));
  });
});
