import { reviewTable, treeRows, type ReviewRow } from '../../../src/i18n/reviewSheet';
import { DEFAULT_CONFIG } from '../../../src/config/defaultConfig';
import { MOCK_ROOM_READ, MOCK_NOTES_FR } from '../../../src/domain/roomRead';
import { wallsInstruction } from '../../../src/domain/paint';
import { EMAIL_MESSAGES } from '../email/messages';
import { STYLES } from '../seed/styles.data';

function section(title: string, note: string, rows: ReviewRow[]): string[] {
  return [`## ${title}`, '', `> ${note}`, '', ...reviewTable(rows), ''];
}

/**
 * The second proofreading sheet: customer-facing French that lives outside
 * src/i18n/fr.ts. docs/i18n/fr-review-content.md is generated from it
 * (npm run i18n:review).
 */
export function contentReviewSheet(): string {
  const custom = wallsInstruction({ walls: 'custom', wallColour: '{a}' }, { paint: [] }, 'fr');
  const walls: ReviewRow[] = [
    ['walls.custom', custom.edit, custom.editDisplay],
    ...STYLES.map((s): ReviewRow => {
      const w = wallsInstruction({ walls: 'style' }, s, 'fr');
      return [`walls.${s.slug}`, w.edit, w.editDisplay];
    }),
  ];
  const styles = STYLES.flatMap((s): ReviewRow[] => [
    [`style.${s.slug}.name`, s.name, s.nameFr],
    [`style.${s.slug}.description`, s.description, s.descriptionFr],
  ]);
  const paint = STYLES.flatMap((s) =>
    (s.paint ?? []).map((p, i): ReviewRow => [`paint.${s.slug}.${i + 1}`, `${p.name}: ${p.description}`, p.descriptionFr]),
  );
  const questionnaire = DEFAULT_CONFIG.questionnaire.flatMap((q): ReviewRow[] => [
    [`questionnaire.${q.id}.prompt`, q.prompt, q.promptFr],
    ...(q.options ?? []).flatMap((o): ReviewRow[] => [
      [`questionnaire.${q.id}.${o.value}.label`, o.label, o.labelFr],
      ...(o.description ? [[`questionnaire.${q.id}.${o.value}.description`, o.description, o.descriptionFr] as ReviewRow] : []),
    ]),
  ]);
  const notes = MOCK_ROOM_READ.notes.flatMap((n, i): ReviewRow[] => [
    [`notes.${i + 1}.title`, n.title, MOCK_NOTES_FR[i]?.title],
    [`notes.${i + 1}.detail`, n.detail, MOCK_NOTES_FR[i]?.detail],
  ]);
  return [
    '# French copy outside the app dictionary: proofreading sheet',
    '',
    '> Draft French by Claude, for review by a native Québécois proofreader, alongside docs/i18n/fr-review.md. Regenerate with `npm run i18n:review`.',
    '> {a}, {b}, {c} stand for values filled in by the app. ⍽ marks a no-break space.',
    '> Styles, paint and questionnaire French are the starting drafts; once live, Marjorie can edit them in the admin.',
    '',
    ...section('Emails', 'Edit functions/src/email/messages.ts. Marjorie’s booking email stays English.', treeRows(EMAIL_MESSAGES.en, EMAIL_MESSAGES.fr, 'email')),
    ...section('Walls line', 'The first item under « Ce que nous avons changé dans ce style ». The English column is what the image model is told; customers see only the French. Edit src/domain/paint.ts.', walls),
    ...section('Style names and descriptions', 'Edit functions/src/seed/styles.data.ts (or the admin once live).', styles),
    ...section('Paint descriptions', 'Edit functions/src/seed/paintColours.json (or the admin once live). Paint names stay as the brand writes them.', paint),
    ...section('Questionnaire', 'Edit src/config/defaultConfig.ts (or the admin once live).', questionnaire),
    ...section('Demo room notes', 'Shown in demo mode only; real notes are written by the AI. Edit src/domain/roomRead.ts.', notes),
  ].join('\n');
}
