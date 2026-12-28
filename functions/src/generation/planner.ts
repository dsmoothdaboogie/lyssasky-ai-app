import type { StyleRecipe, RoomIntake, RoomRead } from '../../../src/domain/types';
import { EDIT_ACTIONS, parsePlan, planPrompt } from '../../../src/domain/editPlan';
import type { EditPlan, PlanContext } from '../../../src/domain/editPlan';
import { roomReadPrompt, parseRoomRead, ROOM_READ_SCHEMA } from '../../../src/domain/roomRead';

/** The slice of `ai.models` the planner uses, so tests can pass a fake. */
export type TextModel = { generateContent(req: unknown): Promise<{ text?: string }> };

/** Fast, because the plan adds to the customer's wait. Override with GEMINI_PLANNER_MODEL. */
export const DEFAULT_PLANNER_MODEL = 'gemini-flash-latest';
export const plannerModel = () => process.env.GEMINI_PLANNER_MODEL || DEFAULT_PLANNER_MODEL;

export const PLANNER_TIMEOUT_MS = 20_000;
export const ROOM_READ_TIMEOUT_MS = 30_000;

type Photo = { bytes: Buffer; mimeType: string };

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} timed out`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

async function askJson(models: TextModel, photo: Photo, prompt: string, schema: object, ms: number, what: string): Promise<string> {
  const res = await withTimeout(models.generateContent({
    model: plannerModel(),
    contents: [{ role: 'user', parts: [
      { inlineData: { data: photo.bytes.toString('base64'), mimeType: photo.mimeType } },
      { text: prompt },
    ] }],
    config: { responseMimeType: 'application/json', responseJsonSchema: schema },
  }), ms, what);
  return res.text ?? '';
}

const str = { type: 'string' };
const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    roomType: str,
    fixed: { type: 'array', items: str },
    edits: {
      type: 'array', minItems: 5, maxItems: 7,
      items: {
        type: 'object',
        properties: { action: { type: 'string', enum: [...EDIT_ACTIONS] }, target: str, change: str },
        required: ['action', 'target', 'change'],
      },
    },
  },
  required: ['roomType', 'fixed', 'edits'],
};

/** Designer-rules plan for one look: 5–7 edits for the image model. */
export async function planLook(
  models: TextModel,
  input: { style: { name: string; recipe: StyleRecipe }; photo: Photo; context: PlanContext },
): Promise<EditPlan> {
  const prompt = planPrompt(input.style, { rules: true, context: input.context });
  return parsePlan(await askJson(models, input.photo, prompt, PLAN_SCHEMA, PLANNER_TIMEOUT_MS, 'planner'));
}

/** "What Marjorie notices": 3 notes on the original photo. */
export async function readRoom(models: TextModel, photo: Photo, intake?: RoomIntake): Promise<Omit<RoomRead, 'createdAt'>> {
  return parseRoomRead(await askJson(models, photo, roomReadPrompt(intake), ROOM_READ_SCHEMA, ROOM_READ_TIMEOUT_MS, 'room read'));
}

export async function geminiTextModel(apiKey: string): Promise<TextModel> {
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({ apiKey }).models as unknown as TextModel;
}
