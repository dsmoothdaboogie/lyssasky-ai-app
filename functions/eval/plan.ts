import type { GoogleGenAI } from '@google/genai';
import type { Style } from '../../src/domain/types';
import { FIXED_FEATURE_RULES, ALLOWED_CHANGES, moodText } from '../../src/domain/prompt';
import { designRulesText, PROPORTION_REMINDER } from './designRules';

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
}

export interface EditPlan {
  roomType: string;
  /** Fixed features the planner saw in this photo, kept by name. */
  fixed: string[];
  edits: Edit[];
  /** Plain tips about the original room's placement and scale (plan-rules variant). */
  tips: string[];
}

/** Plan-rules variant: apply basic interior design standards, not just the style. */
export interface RuleOptions { rules?: boolean }

/** Override with EVAL_PLANNER_MODEL. Fast, because in the app it adds to the customer's wait. */
export const DEFAULT_PLANNER_MODEL = 'gemini-flash-latest';
export const plannerModel = () => process.env.EVAL_PLANNER_MODEL || DEFAULT_PLANNER_MODEL;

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
    edits: edits.map((e) => ({ action: e.action, target: String(e.target ?? ''), change: String(e.change ?? '') })),
    tips: Array.isArray(raw.tips) ? raw.tips.map(String) : [],
  };
}

export function planPrompt(style: Style, opts: RuleOptions = {}): string {
  const r = style.recipe;
  const rules = opts.rules ? [
    'Also apply these basic interior design standards, the way a professional stylist would:',
    ...designRulesText(),
    'Look for where this room breaks them (for example a rug that is too small, furniture blocking a window, fireplace or walkway, art hung too high or too small, undersized lamps, cluttered counters).',
    'Write 5 to 7 changes in total:',
    '- at least 3 that make the room read unmistakably as the target style (key furniture, lighting, textiles, colour). The result must look clearly restyled, not lightly refreshed.',
    '- at least 2 that fix placement or scale, with concrete sizes (e.g. "an 8×10 ft rug with the front legs of the sofa and chairs on it").',
    'Do every fix in the target style, so it strengthens the look: replace an undersized rug with a correctly sized rug in the style, swap crowding furniture for a better-scaled piece in the style. Use move to reposition furniture that is already there; never move anything fixed.',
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
    ...FIXED_FEATURE_RULES,
    ALLOWED_CHANGES,
    'Also list the fixed features you can see in this photo (e.g. "white glass-front upper cabinets", "dark diagonal tile floor", "arched window"), and the room type.',
  ].join('\n');
}

export function buildEditPrompt(
  style: Style, plan: EditPlan, answers: { colorMood: string; keep?: string }, opts: RuleOptions = {},
): string {
  const keep = answers.keep?.trim();
  const lines = [
    `Edit this real photograph of a ${plan.roomType} to restyle it as ${style.name}. This is the customer's own room.`,
    'Make only these changes:',
    ...plan.edits.map((e, i) => `${i + 1}. ${renderEdit(e)}`),
    `Keep everything else exactly as it is${plan.fixed.length ? `, including: ${plan.fixed.join('; ')}` : ''}.`,
    ...(opts.rules ? [PROPORTION_REMINDER] : []),
    ...FIXED_FEATURE_RULES,
    `Overall colour mood: ${moodText(answers.colorMood)}.`,
    `Avoid: ${style.recipe.avoid}.`,
  ];
  if (keep) lines.push(`Keep the following elements from the original room unchanged: ${keep}.`);
  lines.push('Produce a photorealistic result at the same camera angle and framing as the input.');
  return lines.join('\n');
}

export async function planEdits(
  ai: GoogleGenAI, style: Style, photo: { bytes: Buffer; mimeType: string }, opts: RuleOptions = {},
): Promise<EditPlan> {
  const str = { type: 'string' };
  const res = await ai.models.generateContent({
    model: plannerModel(),
    contents: [{ role: 'user', parts: [
      { inlineData: { data: photo.bytes.toString('base64'), mimeType: photo.mimeType } },
      { text: planPrompt(style, opts) },
    ] }],
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          roomType: str,
          fixed: { type: 'array', items: str },
          edits: {
            type: 'array', minItems: opts.rules ? 5 : 4, maxItems: opts.rules ? 7 : 6,
            items: {
              type: 'object',
              properties: { action: { type: 'string', enum: EDIT_ACTIONS.filter((a) => opts.rules || a !== 'move') }, target: str, change: str },
              required: ['action', 'target', 'change'],
            },
          },
          ...(opts.rules ? { tips: { type: 'array', minItems: 3, maxItems: 3, items: str } } : {}),
        },
        required: ['roomType', 'fixed', 'edits', ...(opts.rules ? ['tips'] : [])],
      },
    },
  });
  return parsePlan(res.text ?? '');
}
