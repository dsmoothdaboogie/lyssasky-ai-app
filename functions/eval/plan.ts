import type { GoogleGenAI } from '@google/genai';
import type { Style } from '../../src/domain/types';
import type { PlanContext } from '../../src/domain/editPlan';
import { wallsInstruction } from '../../src/domain/paint';
import { SCENARIOS, scenarioContext } from './scenarios';
import { EDIT_ACTIONS, parsePlan, planPrompt } from '../../src/domain/editPlan';
import type { EditPlan, RuleOptions } from '../../src/domain/editPlan';

export { renderEdit, buildEditPrompt, parsePlan, planPrompt } from '../../src/domain/editPlan';
export type { EditPlan, Edit, RuleOptions } from '../../src/domain/editPlan';

/** Override with EVAL_PLANNER_MODEL. Fast, because in the app it adds to the customer's wait. */
export const DEFAULT_PLANNER_MODEL = 'gemini-flash-latest';
export const plannerModel = () => process.env.EVAL_PLANNER_MODEL || DEFAULT_PLANNER_MODEL;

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

/** What the live app passes the planner and image prompt for a customer who keeps the style's walls (the default): the style's main paint. */
export function liveContext(style: Style): PlanContext {
  return { walls: wallsInstruction({ walls: 'style' }, style) };
}

/** The live context for one eval case: the room's customer scenario when asked for (and one exists), else the plain live context. */
export function caseContext(room: string, style: Style, useScenario: boolean): PlanContext {
  return useScenario && SCENARIOS[room] ? scenarioContext(room, style) : liveContext(style);
}
