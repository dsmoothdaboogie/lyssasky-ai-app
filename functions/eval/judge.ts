import type { GoogleGenAI } from '@google/genai';
import type { Style } from '../../src/domain/types';
import { parseJudge, parseBlindGuess } from './verdict';
import type { JudgeScores } from './verdict';
import { designRulesText } from '../../src/domain/designRules';

/** Override with EVAL_JUDGE_MODEL. A stronger model than the image model, so it can catch its mistakes. */
export const DEFAULT_JUDGE_MODEL = 'gemini-pro-latest';
export const judgeModel = () => process.env.EVAL_JUDGE_MODEL || DEFAULT_JUDGE_MODEL;

export interface Img { bytes: Buffer; mimeType: string }
const part = (i: Img) => ({ inlineData: { data: i.bytes.toString('base64'), mimeType: i.mimeType } });

const score = { type: 'integer', minimum: 1, maximum: 5 };

export function judgePrompt(style: Style): string {
  const r = style.recipe;
  return [
    'You are an exacting senior interior designer reviewing an AI restyle of a client\'s own room photo before it is shown to a paying customer.',
    'Image 1 is the BEFORE photo. Image 2 is the AFTER restyle.',
    `Requested style: ${style.name} — ${r.description}`,
    `Expected materials: ${r.materials}. Palette: ${r.palette}. Furniture: ${r.furniture}.`,
    `Must avoid: ${r.avoid}.`,
    'Score each from 1 (bad) to 5 (excellent). A 4 means "good enough to show a paying customer". Be strict.',
    '- style: does the AFTER read unmistakably as this style (materials, palette, furniture), not a generic makeover?',
    '- sameRoom: is it clearly the same room? Windows, doors, walls, ceiling, fireplace, built-ins, flooring layout and camera angle must be kept; furniture, rugs, decor, light fixtures, wall paint colour and cabinet paint colour or hardware may change. Deduct for moved, added or removed windows, doors or architecture, rebuilt cabinetry, or a different floor.',
    '- photoreal: would it pass as a real photograph? Deduct for warped lines, melted or impossible objects, garbled details, odd lighting.',
    '- avoid: 5 if none of the "must avoid" items appear; lower for each one that does.',
    '- design: would a professional interior designer sign off on the placement and scale in the AFTER? Judge it against these standards:',
    ...designRulesText(),
    '  Deduct for a rug too small or floating, furniture pushed against walls or blocking paths, art hung too high or too small for its wall, out-of-scale furniture, lamps or pendants, pendants at the wrong height, and cluttered surfaces. Judge only what is visible.',
    'reason: one short sentence naming the main strength or, if any score is below 4, the main problem.',
  ].join('\n');
}

export function blindPrompt(styles: Style[]): string {
  return [
    'This is a photo of a room designed in exactly one of these interior styles:',
    ...styles.map((s) => `- ${s.slug}: ${s.name} — ${s.description}`),
    'Which one does it show most clearly? Answer with its slug.',
  ].join('\n');
}

export async function judgeRestyle(
  ai: GoogleGenAI, style: Style, before: Img, after: Img,
): Promise<JudgeScores> {
  const res = await ai.models.generateContent({
    model: judgeModel(),
    contents: [{ role: 'user', parts: [part(before), part(after), { text: judgePrompt(style) }] }],
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: { style: score, sameRoom: score, photoreal: score, avoid: score, design: score, reason: { type: 'string' } },
        required: ['style', 'sameRoom', 'photoreal', 'avoid', 'design', 'reason'],
      },
    },
  });
  return parseJudge(res.text ?? '');
}

export async function blindGuess(ai: GoogleGenAI, styles: Style[], after: Img): Promise<string> {
  const slugs = styles.map((s) => s.slug);
  const res = await ai.models.generateContent({
    model: judgeModel(),
    contents: [{ role: 'user', parts: [part(after), { text: blindPrompt(styles) }] }],
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: { style: { type: 'string', enum: slugs } },
        required: ['style'],
      },
    },
  });
  return parseBlindGuess(res.text ?? '', slugs);
}
