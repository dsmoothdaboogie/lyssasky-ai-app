import type { Messages } from './en';

const PLACEHOLDERS = ['{a}', '{b}', '{c}'];

type Tree = { [key: string]: unknown };

function leaves(tree: Tree, prefix = ''): [string, unknown][] {
  return Object.entries(tree).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' ? leaves(v as Tree, key) : [[key, v] as [string, unknown]];
  });
}

/** A message as the proofreader should see it: functions with {a}/{b}/{c}, pipes escaped, no-break spaces as ⍽. */
function cell(v: unknown): string {
  const text = typeof v === 'function' ? String((v as (...a: unknown[]) => unknown)(...PLACEHOLDERS)) : String(v);
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ').replace(/\u00a0/g, '⍽');
}

/**
 * The proofreading sheet for the Québécois reviewer: every customer-facing
 * string, English beside French, one row per key in dictionary order.
 * docs/i18n/fr-review.md is generated from it (npm run i18n:review).
 */
export function reviewSheet(en: Messages, fr: Messages): string {
  const frByKey = new Map(leaves(fr as unknown as Tree));
  const rows = leaves(en as unknown as Tree).map(([key, value]) => `| \`${key}\` | ${cell(value)} | ${cell(frByKey.get(key))} |`);
  return [
    '# French copy: proofreading sheet',
    '',
    '> Draft French by Claude, for review by a native Québécois proofreader. Edit src/i18n/fr.ts, then run `npm run i18n:review`.',
    '> {a}, {b}, {c} stand for values filled in by the app (a number, a date, a name). ⍽ marks a no-break space (French typography before : ; ? ! and inside « »).',
    '> Not covered here: Terms and Privacy (docs/legal/*.fr.md, for the certified translator), style names and descriptions, questionnaire options and paint descriptions (edited in the admin), and the emails (functions/src/email/messages.ts).',
    '',
    '| Key | English | Français |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}
