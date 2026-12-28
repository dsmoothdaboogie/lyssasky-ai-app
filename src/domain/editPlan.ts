import type { StyleRecipe, RoomIntake, RoomRead, ChangeNote } from './types';
export type { ChangeNote } from './types';
import type { WallsInstruction } from './paint';
import { intakeLines } from './roomRead';
import { FIXED_FEATURE_RULES, ALLOWED_CHANGES, moodText, keepLine } from './prompt';
import { designRulesText, PROPORTION_REMINDER } from './designRules';
import type { Lang } from '../i18n/lang';

/** What the prompts need from a style: works for seed data and Firestore docs alike. */
export type StyleLike = { name: string; recipe: StyleRecipe };

/**
 * "Plan then edit" experiment: a text model looks at the photo and writes a
 * short list of concrete replace/add/remove/repaint edits for the style; the
 * image model is then told to make only those changes. Fewer, specific edits
 * should mean less of the picture redrawn: fewer glitches and no rebuilt rooms.
 */

export const EDIT_ACTIONS = ['replace', 'add', 'remove', 'repaint', 'move'] as const;
export type EditAction = (typeof EDIT_ACTIONS)[number];

export interface Edit {
  action: EditAction;
  /** The existing object (replace/remove/repaint), or where to put it (add). */
  target: string;
  /** The new thing (replace/add), colour (repaint) or new position (move); empty for remove. */
  change: string;
  /** The same edit as one sentence in the customer's language (French leads); never sent to the image model. */
  display?: string;
  /** The change in a few plain words, in the customer's language (for "What we changed, and why"). */
  headline?: string;
  /** The design reason for the change, one short sentence in the customer's language. */
  why?: string;
}

export interface EditPlan {
  roomType: string;
  /** Fixed features the planner saw in this photo, kept by name. */
  fixed: string[];
  edits: Edit[];
  /** Plain tips about the original room's placement and scale (plan-rules variant). */
  tips: string[];
}

/** What the planner knows about this customer and room beyond the photo. */
export interface PlanContext {
  intake?: RoomIntake;
  roomRead?: Pick<RoomRead, 'notes' | 'fixed'>;
  walls?: WallsInstruction;
}

/** Plan-rules variant: apply basic interior design standards, not just the style. */
export interface RuleOptions { rules?: boolean; context?: PlanContext; lang?: Lang }

function contextLines(ctx?: PlanContext): string[] {
  if (!ctx) return [];
  const lines = [...intakeLines(ctx.intake)];
  if (ctx.intake && lines.length) lines.push('Address their challenge and wishes where the style allows.');
  if (ctx.roomRead?.notes.length) {
    lines.push('A stylist already noted these issues in the original room; fix them in the target style:');
    lines.push(...ctx.roomRead.notes.map((n) => `- ${n.title}: ${n.detail}`));
  }
  if (ctx.walls?.edit) lines.push(`Your plan must include this change, as one of the edits: ${ctx.walls.edit}`);
  if (ctx.walls?.fixed) lines.push(`Do not repaint the walls: keep ${ctx.walls.fixed}.`);
  return lines;
}

/** A planner edit that repaints any wall: the customer's walls choice overrides these. */
const isWallRepaint = (e: Edit) => e.action === 'repaint' && /\bwalls?\b/i.test(e.target);


const stripThe = (s: string) => s.trim().replace(/^the\s+/i, '');

// The planner sometimes starts the change with its own verb ("replace with …",
// "move to …"), which would read "Replace the X with replace with …".
const LEADING_VERB = /^(?:replaced?(?: it| them)? with|swap(?: it| them)? (?:for|with)|replace|install|introduce|place|add|(?:re)?paint(?: it| them)?(?: in)?)\s+/i;
const MOVE_VERB = /^(?:move|relocate|reposition)(?:\s+(?:it|them|the\s+.+?))?\s+(?=(?:to|side|next|opposite|against|under|beside|closer|away|off|into|onto|along|across|toward|towards|in front|so)\b)/i;
const cleanChange = (e: Edit) => e.change.trim().replace(e.action === 'move' ? MOVE_VERB : LEADING_VERB, '');

export function renderEdit(edit: Edit): string {
  const e = { ...edit, change: cleanChange(edit) };
  switch (e.action) {
    case 'replace': return `Replace the ${stripThe(e.target)} with ${e.change.trim()}.`;
    case 'add': return `Add ${e.change.trim()} ${e.target.trim()}.`;
    case 'remove': return `Remove the ${stripThe(e.target)}.`;
    case 'repaint': return `Repaint the ${stripThe(e.target)} in ${e.change.trim()}.`;
    case 'move': return `Move the ${stripThe(e.target)} ${e.change.trim()}.`;
  }
}

export function parsePlan(text: string): EditPlan {
  const raw = JSON.parse(text) as Partial<EditPlan>;
  const edits = Array.isArray(raw.edits) ? raw.edits : [];
  if (edits.length < 1 || edits.length > 8) throw new Error(`plan must have 1–8 edits, got ${edits.length}`);
  for (const e of edits) {
    if (!EDIT_ACTIONS.includes(e.action)) throw new Error(`plan has an unknown action "${String(e.action)}"`);
  }
  return {
    roomType: String(raw.roomType ?? 'room'),
    fixed: Array.isArray(raw.fixed) ? raw.fixed.map(String) : [],
    edits: edits.map((e) => ({
      action: e.action, target: String(e.target ?? ''), change: String(e.change ?? ''),
      ...(typeof e.display === 'string' ? { display: e.display } : {}),
      ...(typeof e.headline === 'string' ? { headline: e.headline } : {}),
      ...(typeof e.why === 'string' ? { why: e.why } : {}),
    })),
    tips: Array.isArray(raw.tips) ? raw.tips.map(String) : [],
  };
}

export function planPrompt(style: StyleLike, opts: RuleOptions = {}): string {
  const r = style.recipe;
  const rules = opts.rules ? [
    'Also apply these basic interior design standards, the way a professional stylist would:',
    ...designRulesText(),
    'Look for where this room breaks them (for example a rug that is too small, furniture blocking a window, fireplace or walkway, art hung too high or too small, undersized lamps, cluttered counters).',
    'Write 5 to 7 changes in total:',
    '- at least 3 that make the room read unmistakably as the target style (key furniture, lighting, textiles, colour). The result must look clearly restyled, not lightly refreshed.',
    '- at least 2 that fix placement or scale, with concrete sizes (e.g. "an 8×10 ft rug with the front legs of the sofa and chairs on it").',
    'Name every light fixture by its shape and finish (e.g. "a linear matte black pendant with opal glass shades"), never just "a chandelier", and never choose anything on the Avoid list.',
    'Do every fix in the target style, so it strengthens the look: replace an undersized rug with a correctly sized rug in the style, swap crowding furniture for a better-scaled piece in the style. Use move to reposition furniture that is already there; never move anything fixed.',
    'List the changes from the biggest visual effect to the smallest.',
    `For each change also write headline: the change in a few plain words for the homeowner (e.g. "A larger 9×12 rug under the bed"), and why: one short sentence (under 20 words) giving the design reason, the way a stylist would explain it: a practical reason (scale, placement, light, flow, balance or comfort), not a description of the style (e.g. "A rug under the lower two-thirds of the bed anchors it and makes the room feel finished."). No jargon, no brand names.${opts.lang === 'fr' ? '' : ' Write headline and why in plain English.'}`,
    'Finally, write 3 tips: short, warm, plain-language notes to the homeowner about the placement or scale in their ORIGINAL photo that a stylist would fix first, with a concrete measurement where it helps (e.g. "Your rug is floating — go up to 8×10 so the front legs of the sofa sit on it."). No jargon, no brand names.',
  ] : [];
  return [
    'You are a senior interior designer planning a realistic restyle of the room in this photo, the way a homeowner could actually do it with furniture, decor, lighting and paint.',
    `Target style: ${style.name} — ${r.description}`,
    `Materials: ${r.materials}. Palette: ${r.palette}. Furniture: ${r.furniture}. Avoid: ${r.avoid}.`,
    ...(opts.rules ? [] : ['Write 4 to 6 specific changes that would make this room read clearly as this style. Prefer the few changes with the biggest visual effect.']),
    '- replace: name the existing object exactly as it appears (colour, material, position) and the specific replacement.',
    '- add: what to add and exactly where.',
    '- remove: clutter or decor that fights the style.',
    '- repaint: walls or cabinet fronts, and the colour.',
    ...(opts.rules ? ['- move: an existing piece of furniture, and exactly where it goes.'] : []),
    ...rules,
    ...contextLines(opts.context),
    ...FIXED_FEATURE_RULES,
    ALLOWED_CHANGES,
    'Also list the fixed features you can see in this photo (e.g. "white glass-front upper cabinets", "dark diagonal tile floor", "arched window"), and the room type.',
    ...(opts.lang === 'fr' ? [
      'Write action, target, change, fixed features and room type in English. Write headline and why in natural Canadian French (Québec usage, French typography). For each edit, also write display: the same change as one short sentence to the homeowner in natural Canadian French (Québec usage, French typography), starting with a verb in the infinitive (e.g. "Remplacer le canapé gris par un canapé bas en chêne.").',
    ] : []),
  ].join('\n');
}

/**
 * The plan's edits as the image model sees them. The customer's walls choice is
 * the one authority on wall colour: when it says repaint or keep, the planner's
 * own wall repaints are dropped and the walls edit (if any) is added.
 */
export function editLines(plan: EditPlan, walls?: WallsInstruction): string[] {
  const decided = Boolean(walls?.edit || walls?.fixed);
  const edits = plan.edits.filter((e) => !(decided && isWallRepaint(e))).map(renderEdit);
  if (walls?.edit) edits.push(walls.edit);
  return edits;
}

/**
 * The same list for the customer's screen: each kept edit's French `display`
 * (the English line when it is missing), then the walls line in French.
 */
export function editDisplayLines(plan: EditPlan, walls?: WallsInstruction): string[] {
  const decided = Boolean(walls?.edit || walls?.fixed);
  const lines = plan.edits.filter((e) => !(decided && isWallRepaint(e))).map((e) => e.display?.trim() || renderEdit(e));
  const wallsLine = walls?.editDisplay ?? walls?.edit;
  if (wallsLine) lines.push(wallsLine);
  return lines;
}

export function buildEditPrompt(
  style: StyleLike, plan: EditPlan, answers: { colorMood: string; keep?: string }, opts: RuleOptions = {},
): string {
  const keep = answers.keep?.trim();
  const walls = opts.context?.walls;
  const edits = editLines(plan, walls);
  const fixed = walls?.fixed ? [...plan.fixed, walls.fixed] : plan.fixed;
  const lines = [
    `Edit this real photograph of a ${plan.roomType} to restyle it as ${style.name}. This is the customer's own room.`,
    'Make only these changes:',
    ...edits.map((e, i) => `${i + 1}. ${e}`),
    `Keep everything else exactly as it is${fixed.length ? `, including: ${fixed.join('; ')}` : ''}.`,
    ...(opts.rules ? [PROPORTION_REMINDER] : []),
    ...FIXED_FEATURE_RULES,
    `Overall colour mood: ${moodText(answers.colorMood)}.`,
    `Avoid: ${style.recipe.avoid}.`,
  ];
  if (keep) lines.push(keepLine(keep));
  lines.push('Produce a photorealistic result at the same camera angle and framing as the input.');
  return lines.join('\n');
}

/**
 * "What we changed, and why": the first 4 changes the planner gave a headline
 * and a reason (it lists the biggest first). The planner's own wall repaints
 * are left out when the customer decided the walls; the wall colour has its own card.
 */
export function changeNotes(plan: EditPlan, walls?: WallsInstruction, max = 4): ChangeNote[] {
  const decided = Boolean(walls?.edit || walls?.fixed);
  return plan.edits
    .filter((e) => !(decided && isWallRepaint(e)))
    .map((e) => ({ text: e.headline?.trim() ?? '', why: e.why?.trim() ?? '' }))
    .filter((c) => c.text && c.why)
    .slice(0, max);
}
