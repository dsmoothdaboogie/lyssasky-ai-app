import { describe, it, expect, vi, afterEach } from 'vitest';
import { planLook, readRoom, plannerModel, planSchema, PLANNER_TIMEOUT_MS, ROOM_READ_TIMEOUT_MS } from './planner';
import type { TextModel } from './planner';

const style = {
  name: 'Japandi',
  recipe: { description: 'calm', materials: 'oak', palette: 'clay', furniture: 'low', avoid: 'gloss' },
};
const photo = { bytes: Buffer.from('img'), mimeType: 'image/jpeg' };
const plan = {
  roomType: 'living room', fixed: ['arched window'],
  edits: [{ action: 'move', target: 'armchair', change: 'beside the sofa' }, { action: 'add', target: 'by the sofa', change: 'a floor lamp' }],
};
const read = { roomType: 'living room', fixed: [], notes: [1, 2, 3].map((n) => ({ title: `T${n}`, detail: `D${n}` })) };

function fake(text: string | (() => Promise<{ text?: string }>)) {
  const calls: any[] = [];
  const models: TextModel = {
    generateContent: (req) => { calls.push(req); return typeof text === 'string' ? Promise.resolve({ text }) : text(); },
  };
  return { models, calls };
}

afterEach(() => { vi.useRealTimers(); delete process.env.GEMINI_PLANNER_MODEL; });

describe('planLook', () => {
  it('sends the photo and plan prompt to the flash planner and returns the plan', async () => {
    const { models, calls } = fake(JSON.stringify(plan));
    const out = await planLook(models, { style, photo, context: { intake: { challenges: ['dark'] } } });
    expect(out.edits).toHaveLength(2);
    expect(out.edits[0].action).toBe('move');
    const req = calls[0];
    expect(req.model).toBe('gemini-flash-latest');
    const parts = req.contents[0].parts;
    expect(parts[0].inlineData).toEqual({ data: Buffer.from('img').toString('base64'), mimeType: 'image/jpeg' });
    expect(parts[1].text).toContain('Too dark');
    expect(parts[1].text).toMatch(/5 to 7 changes/);
    const edits = req.config.responseJsonSchema.properties.edits;
    expect([edits.minItems, edits.maxItems]).toEqual([5, 7]);
    expect(edits.items.properties.action.enum).toContain('move');
  });
  it('honours GEMINI_PLANNER_MODEL', async () => {
    process.env.GEMINI_PLANNER_MODEL = 'gemini-x';
    expect(plannerModel()).toBe('gemini-x');
    const { models, calls } = fake(JSON.stringify(plan));
    await planLook(models, { style, photo, context: {} });
    expect(calls[0].model).toBe('gemini-x');
  });
  it('rejects when the model returns bad JSON', async () => {
    await expect(planLook(fake('not json').models, { style, photo, context: {} })).rejects.toThrow();
  });
  it('rejects with timed out when the model never answers', async () => {
    vi.useFakeTimers();
    const p = planLook(fake(() => new Promise(() => {})).models, { style, photo, context: {} });
    const assertion = expect(p).rejects.toThrow(/timed out/);
    await vi.advanceTimersByTimeAsync(PLANNER_TIMEOUT_MS);
    await assertion;
  });
});

describe('readRoom', () => {
  it('returns 3 notes and sends the intake', async () => {
    const { models, calls } = fake(JSON.stringify(read));
    const out = await readRoom(models, photo, { challenges: ['layout'], change: 'more seating' });
    expect(out.notes).toHaveLength(3);
    expect(calls[0].contents[0].parts[1].text).toContain('"more seating"');
    expect(calls[0].config.responseJsonSchema.properties.notes.maxItems).toBe(3);
  });
  it('rejects a read with 2 notes', async () => {
    await expect(readRoom(fake(JSON.stringify({ ...read, notes: read.notes.slice(0, 2) })).models, photo)).rejects.toThrow(/3/);
  });
  it('rejects with timed out after its own limit', async () => {
    vi.useFakeTimers();
    const p = readRoom(fake(() => new Promise(() => {})).models, photo);
    const assertion = expect(p).rejects.toThrow(/timed out/);
    await vi.advanceTimersByTimeAsync(ROOM_READ_TIMEOUT_MS - 1);
    await vi.advanceTimersByTimeAsync(1);
    await assertion;
  });
});

describe('planner in French', () => {
  it('fr plan schema requires display', () => {
    expect(planSchema('fr').properties.edits.items.required).toContain('display');
    expect(planSchema('fr').properties.edits.items.properties).toHaveProperty('display');
    expect(planSchema('en').properties.edits.items.required).not.toContain('display');
  });
  it('asks for a headline and a why on every edit, in both languages', () => {
    for (const lang of ['en', 'fr'] as const) {
      expect(planSchema(lang).properties.edits.items.required).toEqual(expect.arrayContaining(['headline', 'why']));
      expect(planSchema(lang).properties.edits.items.properties).toHaveProperty('why');
    }
  });
  it('planLook with fr sends the French schema and prompt, and keeps display', async () => {
    const frPlan = { ...plan, edits: plan.edits.map((e) => ({ ...e, display: `FR ${e.target}` })) };
    const { models, calls } = fake(JSON.stringify(frPlan));
    const out = await planLook(models, { style, photo, context: {} }, 'fr');
    expect(out.edits[0].display).toBe('FR armchair');
    expect(calls[0].config.responseJsonSchema.properties.edits.items.required).toContain('display');
    expect(calls[0].contents[0].parts[1].text).toMatch(/Canadian French/);
  });
  it('readRoom with fr sends the French schema and keeps notesDisplay', async () => {
    const notesDisplay = read.notes.map((n) => ({ title: `${n.title} fr`, detail: `${n.detail} fr` }));
    const { models, calls } = fake(JSON.stringify({ ...read, notesDisplay }));
    const out = await readRoom(models, photo, undefined, 'fr');
    expect(out.notesDisplay).toEqual(notesDisplay);
    expect(calls[0].config.responseJsonSchema.required).toContain('notesDisplay');
  });
});

describe('planner time budget', () => {
  it('allows 30s (the planner takes 13–16s and times out at 20s on long rooms) and still leaves time to refund', async () => {
    const { PROVIDER_ATTEMPT_TIMEOUT_MS } = await import('./generateImage');
    expect(PLANNER_TIMEOUT_MS).toBe(30_000);
    // Planner + two image attempts must finish inside the 180s function timeout with room to spare.
    expect(PLANNER_TIMEOUT_MS + 2 * PROVIDER_ATTEMPT_TIMEOUT_MS).toBeLessThanOrEqual(150_000);
  });
});
