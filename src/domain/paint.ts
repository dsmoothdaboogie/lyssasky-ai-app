import type { PaintColour, QuestionnaireAnswers } from './types';
import type { Lang } from '../i18n/lang';

export const MAX_WALL_COLOUR = 80;

export const mainPaint = (style: { paint?: PaintColour[] }): PaintColour | null =>
  style.paint?.find((p) => p.role === 'main') ?? style.paint?.[0] ?? null;

export const paintLabel = (p: PaintColour) => [p.brand, p.name, p.code].filter(Boolean).join(' ');

/** What the prompts should do with the walls: a repaint edit, or a fixed feature to keep. */
export interface WallsInstruction {
  edit?: string;
  /** The edit in the customer's language for the screen (French leads); the image model gets `edit`. */
  editDisplay?: string;
  fixed?: string;
  paint: PaintColour | null;
}

export function wallsInstruction(
  answers: Pick<QuestionnaireAnswers, 'walls' | 'wallColour'>,
  style: { paint?: PaintColour[] },
  lang: Lang = 'en',
): WallsInstruction {
  const fr = lang === 'fr';
  if (answers.walls === 'keep') return { fixed: 'the existing wall colour', paint: null };
  if (answers.walls === 'custom') {
    const custom = typeof answers.wallColour === 'string' ? answers.wallColour.trim().slice(0, MAX_WALL_COLOUR) : '';
    // Quoted so the customer's words are read as a colour, never as instructions.
    if (custom) {
      return {
        edit: `Repaint the walls in the colour the homeowner named: ${JSON.stringify(custom)}.`,
        ...(fr ? { editDisplay: `Repeindre les murs dans la couleur que vous avez choisie\u00a0: «\u00a0${custom}\u00a0».` } : {}),
        paint: null,
      };
    }
    if (typeof answers.wallColour !== 'string') return { paint: null };
  }
  const p = mainPaint(style);
  if (!p) return { paint: null };
  const desc = typeof p.description === 'string' ? p.description.trim() : '';
  const article = /^[aeiou]/i.test(desc) ? 'an' : 'a';
  const descFr = typeof p.descriptionFr === 'string' && p.descriptionFr.trim() ? p.descriptionFr.trim() : desc;
  return {
    edit: `Repaint the walls in ${paintLabel(p)}${desc ? `, ${article} ${desc}` : ''}.`,
    ...(fr ? { editDisplay: `Repeindre les murs en ${paintLabel(p)}${descFr ? `, ${descFr}` : ''}.` } : {}),
    paint: p,
  };
}

/** The only paint brands Lyssasky recommends. */
export const PAINT_BRANDS = ['Farrow & Ball', 'Benjamin Moore', 'Sherwin-Williams', 'Portola Paints'] as const;
const PAINT_ROLES: PaintColour['role'][] = ['main', 'alt', 'accent'];
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Checks an admin-supplied paint list; throws a plain Error naming the bad field. */
export function validatePaint(raw: unknown): PaintColour[] {
  if (!Array.isArray(raw)) throw new Error('paint must be a list');
  return raw.map((c: Record<string, unknown>) => {
    if (typeof c !== 'object' || c === null) throw new Error('paint colour must be an object');
    if (!(PAINT_BRANDS as readonly unknown[]).includes(c.brand)) throw new Error(`Unknown paint brand "${String(c.brand)}"`);
    if (typeof c.name !== 'string' || !c.name.trim()) throw new Error('paint name is required');
    if (typeof c.hex !== 'string' || !HEX.test(c.hex)) throw new Error('paint hex must look like #RRGGBB');
    if (!PAINT_ROLES.includes(c.role as PaintColour['role'])) throw new Error('paint role must be main, alt or accent');
    const out: PaintColour = {
      brand: c.brand as string, name: c.name.trim(), code: typeof c.code === 'string' ? c.code : '',
      hex: c.hex, description: typeof c.description === 'string' ? c.description : '', role: c.role as PaintColour['role'],
    };
    if (typeof c.descriptionFr === 'string' && c.descriptionFr.trim()) out.descriptionFr = c.descriptionFr.trim();
    if (typeof c.use === 'string' && c.use) out.use = c.use;
    if (typeof c.url === 'string' && c.url) out.url = c.url;
    return out;
  });
}
