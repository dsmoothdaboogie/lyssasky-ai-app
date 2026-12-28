/**
 * Real-AI eval: restyles each photo in eval/rooms/ in every style with the
 * same prompt and model customers get, then grades each result with basic
 * image checks, an AI judge, and a blind "which style is this?" test.
 *
 * Costs real money (about $0.10 per image). Run on demand:
 *   npm run eval:ai                                  # every room × every style
 *   npm run eval:ai -- --rooms kitchen --styles boho,coastal
 *   npm run eval:ai -- --no-judge                    # images + basic checks only
 *   npm run eval:ai -- --variant plan                # plan-then-edit prompt experiment
 *   npm run eval:ai -- --variant plan-rules          # plan-then-edit + interior design rules
 *   npm run eval:ai -- --variant live                # exactly what customers get: live planner + the style's wall paint
 *   npm run eval:ai -- --variant live --scenario     # ...plus each room's customer scenario (challenges, wishes, wall colour) and room read
 *   npm run eval:ai -- --rejudge results/<dir>       # re-score an earlier run's images with today's judge
 * Writes eval/results/<timestamp>/report.html (git-ignored).
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, extname, basename, resolve } from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { STYLES } from '../src/seed/styles.data';
import { buildGenerationPrompt } from '../../src/domain/prompt';
import { createGeminiGenerationProvider, DEFAULT_IMAGE_MODEL } from '../src/generation/geminiProvider';
import { imageStats, meanAbsDiff, basicChecks } from './checks';
import { judgeRestyle, blindGuess, judgeModel } from './judge';
import type { Img } from './judge';
import { casePasses, summarize, runPasses } from './verdict';
import type { CaseResult } from './verdict';
import { renderReport } from './report';
import { planEdits, buildEditPrompt, renderEdit, plannerModel, caseContext } from './plan';
import { SCENARIOS } from './scenarios';
import { planLook, readRoom, type TextModel } from '../src/generation/planner';
import { editLines, changeNotes } from '../../src/domain/editPlan';
import type { Style } from '../../src/domain/types';

const EVAL_DIR = resolve(__dirname);
const ROOMS_DIR = join(EVAL_DIR, 'rooms');
const COST_PER_IMAGE = 0.1;
const ATTEMPT_TIMEOUT_MS = 90_000;

/** A colour mood that suits each style, standing in for the customer's questionnaire answer. */
const MOOD: Record<string, string> = {
  scandi: 'light_airy', japandi: 'neutral_calm', mid_century: 'warm_cozy', modern_farmhouse: 'warm_cozy',
  boho: 'warm_cozy', coastal: 'light_airy', industrial: 'bold_dramatic', traditional: 'warm_cozy',
  modern_traditional: 'bold_dramatic', transitional: 'neutral_calm',
};
const MIME: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const EXT: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const list = (v?: string) => v?.split(',').map((s) => s.trim()).filter(Boolean);

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let t: NodeJS.Timeout;
  return Promise.race([
    work,
    new Promise<never>((_, rej) => { t = setTimeout(() => rej(new Error(`timed out after ${ms / 1000}s`)), ms); }),
  ]).finally(() => clearTimeout(t));
}

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await fn(item);
  }));
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set (put it in functions/.env.local).');

  const wantRooms = list(arg('rooms'));
  const wantStyles = list(arg('styles'));
  const judging = !process.argv.includes('--no-judge');
  const concurrency = Number(arg('concurrency') ?? 4);
  const variant = arg('variant') ?? 'recipe';
  if (!['recipe', 'plan', 'plan-rules', 'live'].includes(variant)) throw new Error('--variant must be recipe, plan, plan-rules or live');
  const rejudgeDir = arg('rejudge');
  if (rejudgeDir) return rejudge(resolve(rejudgeDir), concurrency);

  const rooms = readdirSync(ROOMS_DIR)
    .filter((f) => MIME[extname(f).toLowerCase()])
    .map((f) => ({ name: basename(f, extname(f)), file: f, mimeType: MIME[extname(f).toLowerCase()] }))
    .filter((r) => !wantRooms || wantRooms.includes(r.name));
  const styles = STYLES.filter((s) => s.active && (!wantStyles || wantStyles.includes(s.slug)));
  if (!rooms.length) throw new Error(`No room photos found in ${ROOMS_DIR} (jpg/png/webp).`);
  if (!styles.length) throw new Error(`No styles match. Known: ${STYLES.map((s) => s.slug).join(', ')}`);

  const stamp = `${new Date().toISOString().replace(/[:.]/g, '-')}${variant === 'recipe' ? '' : `-${variant}`}`;
  const outDir = join(EVAL_DIR, 'results', stamp);
  mkdirSync(join(outDir, 'rooms'), { recursive: true });

  const imageModel = process.env.GEMINI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL;
  const cases = rooms.flatMap((room) => styles.map((style) => ({ room, style })));
  console.log(`Restyling ${rooms.length} room(s) × ${styles.length} style(s) = ${cases.length} images with ${imageModel}` +
    `${variant !== 'recipe' ? `, edits planned by ${plannerModel()}${variant === 'plan-rules' || variant === 'live' ? ' with design rules' : ''}${variant === 'live' ? ' and the style wall paint (live pipeline)' : ''}` : ''}${judging ? `, judged by ${judgeModel()}` : ''}. Estimated cost ~$${(cases.length * COST_PER_IMAGE).toFixed(2)}.\n`);

  const provider = createGeminiGenerationProvider(apiKey);
  const ai = new GoogleGenAI({ apiKey });
  const before = new Map(rooms.map((r) => {
    copyFileSync(join(ROOMS_DIR, r.file), join(outDir, 'rooms', r.file));
    return [r.name, { bytes: readFileSync(join(ROOMS_DIR, r.file)), mimeType: r.mimeType }];
  }));
  const beforeStats = new Map(await Promise.all(rooms.map(async (r) => [r.name, await imageStats(before.get(r.name)!.bytes)] as const)));

  const results: CaseResult[] = [];
  await pool(cases, concurrency, async ({ room, style }) => {
    const result = await runCase(room.name, style, before.get(room.name)!, beforeStats.get(room.name)!, {
      provider, ai, outDir, judging, variant, scenario: process.argv.includes('--scenario'),
    });
    results.push(result);
    logCase(result, style);
  });

  // Report order: rooms as found, styles in their gallery order.
  const order = (r: CaseResult) => rooms.findIndex((x) => x.name === r.room) * 100 + styles.findIndex((s) => s.slug === r.styleSlug);
  results.sort((a, b) => order(a) - order(b));

  const summary = summarize(results);
  writeFileSync(join(outDir, 'results.json'), JSON.stringify({ variant, imageModel, judgeModel: judgeModel(), summary, results }, null, 2));
  writeFileSync(join(outDir, 'report.html'), renderReport({
    runAt: new Date().toISOString(), imageModel: `${imageModel} · prompt: ${variant === 'recipe' ? 'style recipe' : `plan-then-edit${variant === 'plan-rules' ? ' + design rules' : variant === 'live' ? ' + design rules + wall paint (live)' : ''} (${plannerModel()})`}`, judgeModel: judging ? judgeModel() : 'none',
    rooms: rooms.map((r) => ({ name: r.name, file: `rooms/${r.file}` })),
    styleNames: Object.fromEntries(STYLES.map((s) => [s.slug, s.name])),
    results,
  }));

  const ok = judging ? runPasses(summary) : summary.total > 0 && results.every((r) => !r.error && r.checks.every((c) => c.ok));
  console.log(`\n${ok ? 'RUN PASSED' : 'RUN FAILED'}: ${summary.passed}/${summary.total} passed` +
    (judging ? `, blind style test ${summary.blindCorrect}/${summary.blindTotal}` : ' (no judge)'));
  console.log(`Report: ${join(outDir, 'report.html')}`);
  process.exitCode = ok ? 0 : 1;
}

function logCase(result: CaseResult, style: Style) {
  const mark = casePasses(result) ? 'PASS' : 'FAIL';
  const j = result.judge;
  console.log(`${mark}  ${result.room.padEnd(12)} ${style.name.padEnd(18)}` +
    (j ? ` style ${j.style} room ${j.sameRoom} real ${j.photoreal} avoid ${j.avoid} design ${j.design}` : '') +
    (result.blindGuess ? `  blind: ${result.blindGuess === style.slug ? 'ok' : result.blindGuess}` : '') +
    (result.error ? `  ${result.error}` : '') +
    result.checks.filter((c) => !c.ok).map((c) => `  [${c.name}: ${c.detail}]`).join(''));
}

async function runCase(
  room: string, style: Style, input: { bytes: Buffer; mimeType: string },
  inputStats: Awaited<ReturnType<typeof imageStats>>,
  ctx: { provider: ReturnType<typeof createGeminiGenerationProvider>; ai: GoogleGenAI; outDir: string; judging: boolean; variant: string; scenario?: boolean },
): Promise<CaseResult> {
  const result: CaseResult = { room, styleSlug: style.slug, styleName: style.name, checks: [], durationMs: 0 };
  const colorMood = MOOD[style.slug] ?? 'neutral_calm';
  const start = Date.now();
  let prompt: string;
  if (ctx.variant === 'live') {
    const models = ctx.ai.models as unknown as TextModel;
    const context = caseContext(room, style, !!ctx.scenario);
    try {
      if (context.intake) {
        const read = await readRoom(models, input, context.intake);
        context.roomRead = read;
        result.scenario = SCENARIOS[room];
        result.roomNotes = read.notes;
      }
      const plan = await planLook(models, { style, photo: input, context });
      result.edits = editLines(plan, context.walls);
      result.changes = changeNotes(plan, context.walls);
      prompt = buildEditPrompt(style, plan, { colorMood }, { rules: true, context });
    } catch (e) {
      result.durationMs = Date.now() - start;
      result.error = `Planning failed: ${(e as Error).message}`;
      return result;
    }
  } else if (ctx.variant !== 'recipe') {
    const opts = { rules: ctx.variant === 'plan-rules' };
    try {
      const plan = await withTimeout(planEdits(ctx.ai, style, input, opts), ATTEMPT_TIMEOUT_MS);
      result.edits = plan.edits.map(renderEdit);
      if (plan.tips.length) result.tips = plan.tips;
      prompt = buildEditPrompt(style, plan, { colorMood }, opts);
    } catch (e) {
      result.durationMs = Date.now() - start;
      result.error = `Planning failed: ${(e as Error).message}`;
      return result;
    }
  } else {
    prompt = buildGenerationPrompt(style, { roomType: room, styleSlug: style.slug, colorMood, budget: '', timeline: '' });
  }

  let out;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2 && !out; attempt++) {
    try {
      out = await withTimeout(ctx.provider.generate({ photoBytes: input.bytes, mimeType: input.mimeType, prompt }), ATTEMPT_TIMEOUT_MS);
    } catch (e) { lastErr = e; }
  }
  result.durationMs = Date.now() - start;
  if (!out) { result.error = `Generation failed: ${(lastErr as Error)?.message ?? String(lastErr)}`; return result; }

  const file = join(room, `${style.slug}${EXT[out.mimeType] ?? '.png'}`);
  mkdirSync(join(ctx.outDir, room), { recursive: true });
  writeFileSync(join(ctx.outDir, file), out.imageBytes);
  result.outputFile = file;

  try {
    const [stats, diff] = await Promise.all([imageStats(out.imageBytes), meanAbsDiff(input.bytes, out.imageBytes)]);
    result.checks = basicChecks(inputStats, stats, diff);
  } catch (e) {
    result.error = `Not a readable image: ${(e as Error).message}`;
    return result;
  }

  if (ctx.judging) await judgeCase(ctx.ai, result, style, input, { bytes: out.imageBytes, mimeType: out.mimeType });
  return result;
}

/** Waits and retries when Gemini says we hit the per-minute request limit (HTTP 429). */
async function retryRateLimit<T>(work: () => Promise<T>, tries = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try { return await work(); } catch (e) {
      const msg = (e as Error)?.message ?? '';
      if (i >= tries || !/\b429\b|RESOURCE_EXHAUSTED/.test(msg)) throw e;
      const wait = Number(/retry in ([\d.]+)s/.exec(msg)?.[1] ?? 30) + 2 + Math.random() * 5;
      await new Promise((r) => setTimeout(r, wait * 1000));
    }
  }
}

async function judgeCase(ai: GoogleGenAI, result: CaseResult, style: Style, before: Img, after: Img) {
  const [judged, guessed] = await Promise.allSettled([
    retryRateLimit(() => judgeRestyle(ai, style, before, after)),
    // Always choose among every style, even on a partial run, so the test stays fair.
    retryRateLimit(() => blindGuess(ai, STYLES.filter((s) => s.active), after)),
  ]);
  if (judged.status === 'fulfilled') result.judge = judged.value;
  else result.error = `Judge failed: ${(judged.reason as Error)?.message}`;
  if (guessed.status === 'fulfilled') result.blindGuess = guessed.value;
}

/** Re-score an earlier run's images with today's judge, so old and new runs compare fairly. */
async function rejudge(dir: string, concurrency: number) {
  const prior = JSON.parse(readFileSync(join(dir, 'results.json'), 'utf8')) as {
    variant: string; imageModel: string; results: CaseResult[];
  };
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const roomFiles = readdirSync(join(dir, 'rooms'));
  const roomFile = (name: string) => roomFiles.find((f) => basename(f, extname(f)) === name)!;
  const img = (path: string): Img => ({ bytes: readFileSync(path), mimeType: MIME[extname(path).toLowerCase()] ?? 'image/png' });
  console.log(`Re-judging ${prior.results.length} results in ${dir} with ${judgeModel()}.\n`);

  const results = prior.results.map((r) => ({ ...r, judge: undefined, blindGuess: undefined,
    error: r.error?.startsWith('Judge failed') ? undefined : r.error }) as CaseResult);
  await pool(results.filter((r) => r.outputFile && !r.error), concurrency, async (r) => {
    const style = STYLES.find((s) => s.slug === r.styleSlug)!;
    await judgeCase(ai, r, style, img(join(dir, 'rooms', roomFile(r.room))), img(join(dir, r.outputFile!)));
    logCase(r, style);
  });

  const summary = summarize(results);
  writeFileSync(join(dir, 'results-rejudged.json'), JSON.stringify({ ...prior, judgeModel: judgeModel(), summary, results }, null, 2));
  writeFileSync(join(dir, 'report-rejudged.html'), renderReport({
    runAt: `${new Date().toISOString()} (re-judged)`, imageModel: `${prior.imageModel} · prompt: ${prior.variant}`, judgeModel: judgeModel(),
    rooms: [...new Set(results.map((r) => r.room))].map((name) => ({ name, file: `rooms/${roomFile(name)}` })),
    styleNames: Object.fromEntries(STYLES.map((s) => [s.slug, s.name])),
    results,
  }));
  console.log(`\nRE-JUDGED: ${summary.passed}/${summary.total} passed, blind style test ${summary.blindCorrect}/${summary.blindTotal}`);
  console.log(`Report: ${join(dir, 'report-rejudged.html')}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
