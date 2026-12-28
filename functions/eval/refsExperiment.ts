/**
 * Paired experiment: does sending a style's example photos to the image model
 * improve the restyle? Uses the live pipeline with a customer scenario per room
 * (challenges, change/keep wishes, a wall choice) and the live room read. For
 * each room × style, ONE plan is made and generated twice: plain, and with up
 * to 2 of the style's example photos as references. Scoring is done outside
 * (Claude, blind). Images stay in eval/results/ (git-ignored; never commit).
 *
 *   npm run eval:refs -- --styles modern_traditional,transitional
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { homedir } from 'node:os';
import { GoogleGenAI } from '@google/genai';
import { STYLES } from '../src/seed/styles.data';
import { createGeminiGenerationProvider, DEFAULT_IMAGE_MODEL } from '../src/generation/geminiProvider';
import { planLook, readRoom, type TextModel } from '../src/generation/planner';
import { buildEditPrompt, editLines } from '../../src/domain/editPlan';
import { imageStats, meanAbsDiff, basicChecks } from './checks';
import { SCENARIOS, scenarioContext } from './scenarios';
import { pickReferencePhotos, referenceNote, type CreditPhoto } from './refs';

const EVAL_DIR = __dirname;
const MOOD: Record<string, string> = { modern_traditional: 'bold_dramatic', transitional: 'neutral_calm', japandi: 'neutral_calm', scandi: 'light_airy' };
const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : undefined; };

/** Downloads a style photo from the prod bucket once (read-only), caching it in eval/refs-cache/. */
async function refPhoto(path: string): Promise<{ bytes: Buffer; mimeType: string }> {
  const cache = join(EVAL_DIR, 'refs-cache', path.replace(/\//g, '__'));
  if (!existsSync(cache)) {
    const bucket = readFileSync(join(EVAL_DIR, '..', '.env.lyssasky-design'), 'utf8').match(/^STORAGE_BUCKET=(.+)$/m)?.[1]?.trim();
    const token = JSON.parse(readFileSync(join(homedir(), '.config/configstore/firebase-tools.json'), 'utf8')).tokens.access_token;
    const r = await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`Could not download ${path}: ${r.status}`);
    mkdirSync(join(EVAL_DIR, 'refs-cache'), { recursive: true });
    writeFileSync(cache, Buffer.from(await r.arrayBuffer()));
  }
  return { bytes: readFileSync(cache), mimeType: 'image/jpeg' };
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set (functions/.env.local).');
  const styles = STYLES.filter((s) => (arg('styles') ?? 'modern_traditional,transitional').split(',').includes(s.slug));
  const credits = JSON.parse(readFileSync(join(EVAL_DIR, '../../docs/style-photo-credits.json'), 'utf8')).photos as CreditPhoto[];
  const rooms = readdirSync(join(EVAL_DIR, 'rooms')).filter((f) => /\.jpe?g$/i.test(f)).map((f) => basename(f, extname(f))).filter((r) => SCENARIOS[r]);
  const outDir = join(EVAL_DIR, 'results', `${new Date().toISOString().replace(/[:.]/g, '-')}-refs`);
  const n = rooms.length * styles.length * 2;
  console.log(`${rooms.length} rooms × ${styles.length} styles × (plain, with style photos) = ${n} images with ${process.env.GEMINI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL}. Estimated cost ~$${(n * 0.1).toFixed(2)}.`);

  const ai = new GoogleGenAI({ apiKey });
  const models = ai.models as unknown as TextModel;
  const provider = createGeminiGenerationProvider(apiKey);
  const results: unknown[] = [];

  await Promise.all(rooms.map(async (room) => {
    const photo = { bytes: readFileSync(join(EVAL_DIR, 'rooms', `${room}.jpg`)), mimeType: 'image/jpeg' };
    const inStats = await imageStats(photo.bytes);
    const scenario = SCENARIOS[room];
    const read = await readRoom(models, photo, scenario.intake);
    mkdirSync(join(outDir, room), { recursive: true });
    for (const style of styles) {
      const context = { ...scenarioContext(room, style), roomRead: { ...read, createdAt: 0 } };
      let plan;
      for (let i = 0; i < 2 && !plan; i++) { try { plan = await planLook(models, { style, photo, context }); } catch (e) { console.warn(`${room} ${style.slug}: planner attempt ${i + 1} failed: ${(e as Error).message}`); } }
      if (!plan) { results.push({ room, styleSlug: style.slug, error: 'planner failed twice' }); continue; }
      const prompt = buildEditPrompt(style, plan, { colorMood: MOOD[style.slug] ?? 'neutral_calm' }, { rules: true, context });
      const refPaths = pickReferencePhotos(credits, style.slug, room);
      const refs = await Promise.all(refPaths.map(refPhoto));
      const arms = [
        { arm: 'plain', input: { photoBytes: photo.bytes, mimeType: photo.mimeType, prompt } },
        { arm: 'refs', input: { photoBytes: photo.bytes, mimeType: photo.mimeType, prompt: `${prompt}\n${referenceNote(refs.length)}`, referenceImages: refs } },
      ];
      const out = await Promise.all(arms.map(async ({ arm, input }) => {
        for (let i = 0; i < 2; i++) {
          try {
            const g = await provider.generate(input);
            const file = `${style.slug}-${arm}.jpg`;
            writeFileSync(join(outDir, room, file), g.imageBytes);
            const checks = basicChecks(inStats, await imageStats(g.imageBytes), await meanAbsDiff(photo.bytes, g.imageBytes));
            return { arm, file, checks: checks.map((c) => `${c.name}:${c.ok ? 'ok' : c.detail}`) };
          } catch (e) { if (i === 1) return { arm, error: (e as Error).message }; }
        }
      }));
      results.push({ room, styleSlug: style.slug, scenario, roomNotes: read.notes, edits: editLines(plan, context.walls), refPaths, arms: out });
      console.log(`${room.padEnd(12)} ${style.name.padEnd(20)} ${out.map((o) => `${o!.arm}: ${'error' in o! ? o!.error : o!.checks.join(' ')}`).join(' | ')}`);
    }
  }));
  writeFileSync(join(outDir, 'results.json'), JSON.stringify({ imageModel: process.env.GEMINI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL, results }, null, 2));
  console.log(`Results: ${outDir}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
