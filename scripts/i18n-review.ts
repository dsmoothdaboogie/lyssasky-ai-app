// Regenerates the French proofreading sheets: docs/i18n/fr-review.md (app dictionary) and fr-review-content.md (emails, walls line, seed content).
import { mkdirSync, writeFileSync } from 'node:fs';
import { reviewSheet } from '../src/i18n/reviewSheet';
import { en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';
import { contentReviewSheet } from '../functions/src/i18n/contentReviewSheet';

mkdirSync('docs/i18n', { recursive: true });
writeFileSync('docs/i18n/fr-review.md', reviewSheet(en, fr));
writeFileSync('docs/i18n/fr-review-content.md', contentReviewSheet());
console.log('Wrote docs/i18n/fr-review.md and docs/i18n/fr-review-content.md');
