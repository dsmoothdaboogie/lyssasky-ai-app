// Regenerates docs/i18n/fr-review.md, the French proofreading sheet, from the dictionaries.
import { mkdirSync, writeFileSync } from 'node:fs';
import { reviewSheet } from '../src/i18n/reviewSheet';
import { en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';

mkdirSync('docs/i18n', { recursive: true });
writeFileSync('docs/i18n/fr-review.md', reviewSheet(en, fr));
console.log('Wrote docs/i18n/fr-review.md');
