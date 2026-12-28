import { randomUUID } from 'crypto';
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { db, storage } from '../admin';
import { loadConfig } from '../config';
import { buildGenerationPrompt } from '../../../src/domain/prompt';
import { buildEditPrompt, editLines, editDisplayLines, changeNotes } from '../../../src/domain/editPlan';
import type { EditPlan, PlanContext } from '../../../src/domain/editPlan';
import { wallsInstruction } from '../../../src/domain/paint';
import type { WallsInstruction } from '../../../src/domain/paint';
import { planLook, geminiTextModel } from './planner';
import { assertTransition } from '../../../src/domain/leadStatus';
import { logEventDoc } from '../events';
import { sendEmailDoc } from '../email/sendEmail';
import { renderResultReadyHtml, resultUrlFor } from '../email/templates';
import { EMAIL_MESSAGES } from '../email/messages';
import { generateImage } from './generateImage';
import type { GenerationProvider } from './provider';
import type { Lead, Look, QuestionnaireAnswers, Style, StyleRecipe, GenerationRecord, PaintColour, WallsChoice, ChangeNote } from '../../../src/domain/types';
import type { Lang } from '../../../src/i18n/lang';

/**
 * Best-effort "your room preview is ready" email to the customer, fired once
 * a funnel-sourced generation succeeds and the lead has an email on file
 * (captured earlier in the questionnaire step — a lead reached via the
 * test-bench never has one). The link carries the lead's opaque `leadToken`
 * so it works from a brand-new device/browser where a fresh anonymous auth
 * uid wouldn't otherwise satisfy the lead's ownership check (see
 * `getResultByTokenDoc` in `../result.ts`).
 *
 * Wrapped in its own try/catch — separate from the outer runGeneration
 * try/catch — so a mail-composition failure can never be mistaken for a
 * generation failure and flip an already-succeeded lead to 'failed'.
 */
async function sendResultReadyEmail(leadId: string, lead: Lead): Promise<void> {
  if (!lead.email) return;
  try {
    const appBaseUrl = process.env.APP_BASE_URL ?? 'http://localhost:5173';
    const html = renderResultReadyHtml(lead, resultUrlFor(leadId, lead, appBaseUrl));
    await sendEmailDoc({
      to: lead.email,
      subject: EMAIL_MESSAGES[lead.lang === 'fr' ? 'fr' : 'en'].resultReadySubject,
      html,
      kind: 'result_ready',
      leadId,
    });
  } catch (err) {
    console.error(`runGeneration: failed to send result-ready email for lead ${leadId}`, err);
  }
}

export interface LookResult {
  outputPhotoPath: string;
  costEstimate: number;
  durationMs: number;
  /** The changes the image model was told to make (empty when it used the style recipe alone). */
  edits: string[];
  /** The same changes in French, for the customer's screen (French leads only). */
  editsDisplay?: string[];
  /** "What we changed, and why" in the lead's language; absent when the planner gave no reasons. */
  changes?: ChangeNote[];
  changesLang?: Lang;
  paint: PaintColour | null;
  walls: WallsChoice;
}

/** Writes a designer-rules plan for one look. Injected in tests; Gemini in production. */
export type LookPlanner = (input: {
  style: { name: string; recipe: StyleRecipe };
  photo: { bytes: Buffer; mimeType: string };
  context: PlanContext;
  /** The lead's language: French asks the planner for a French line per edit too. */
  lang?: Lang;
}) => Promise<EditPlan>;

/** The Gemini planner when generation is live, otherwise none (mock mode skips planning). */
async function resolvePlanner(): Promise<LookPlanner | undefined> {
  const cfg = await loadConfig();
  const apiKey = process.env.GEMINI_API_KEY;
  if (cfg.generationMode !== 'gemini' || !apiKey) return undefined;
  return async ({ lang, ...input }) => planLook(await geminiTextModel(apiKey), input, lang ?? 'en');
}

/**
 * Shared generation core for the first preview and restyles: style lookup,
 * prompt build, generate (+ watermark), and the GenerationRecord write — for
 * success AND failure. Throws on failure (after recording it); callers own
 * the lead-doc update and failure semantics.
 */
export async function generateLook(
  leadId: string,
  lead: Lead,
  answers: QuestionnaireAnswers,
  provider?: GenerationProvider,
  attemptTimeoutMs?: number,
  planner?: LookPlanner,
): Promise<LookResult> {
  let styleSlug = answers.styleSlug ?? 'unknown';
  let recipeSnapshot: StyleRecipe = { description: '', materials: '', palette: '', furniture: '', avoid: '' };
  let promptSnapshot = '';
  const inputPhotoPath = lead.originalPhotoPath ?? '';
  let plannerStatus: GenerationRecord['planner'];
  let plannedEdits: string[] = [];
  const lang: Lang = lead.lang === 'fr' ? 'fr' : 'en';
  try {
    if (!lead.originalPhotoPath) throw new Error(`Lead ${leadId} has no originalPhotoPath`);
    const style = (await db.collection('styles').doc(answers.styleSlug).get()).data() as Style | undefined;
    if (!style) throw new Error(`Unknown style ${answers.styleSlug}`);
    styleSlug = style.slug;
    recipeSnapshot = style.recipe;
    // Paint is hand-edited data: a bad entry means no repaint, never a lost paid look.
    let walls: WallsInstruction;
    try { walls = wallsInstruction(answers, style, lang); } catch (err) {
      console.warn(`generateLook: bad paint data on style ${style.slug}; no repaint`, err);
      walls = { paint: null };
    }
    const wallsChoice: WallsChoice = answers.walls ?? 'style';
    let edits = walls.edit ? [walls.edit] : [];
    let editsDisplay = walls.editDisplay ? [walls.editDisplay] : [];
    let changes: ChangeNote[] = [];
    promptSnapshot = buildGenerationPrompt({ name: style.name, recipe: style.recipe }, answers, walls);
    plannerStatus = 'skipped';
    const plan = planner ?? await resolvePlanner();
    if (plan) {
      // Planner timeout lives in planLook; any failure falls back to the recipe prompt.
      try {
        const [bytes] = await storage.bucket().file(lead.originalPhotoPath).download();
        // Sample notes from mock mode describe no real room: keep them out of the plan.
        const roomRead = lead.roomRead?.mock ? undefined : lead.roomRead;
        const context: PlanContext = { intake: lead.intake, roomRead, walls };
        const editPlan = await plan({ style: { name: style.name, recipe: style.recipe }, photo: { bytes, mimeType: 'image/jpeg' }, context, lang });
        promptSnapshot = buildEditPrompt(style, editPlan, answers, { rules: true, context });
        edits = editLines(editPlan, walls);
        editsDisplay = editDisplayLines(editPlan, walls);
        changes = changeNotes(editPlan, walls);
        plannerStatus = 'ok';
      } catch (err) {
        console.warn(`generateLook: planner failed for lead ${leadId}; using the recipe prompt`, err);
        plannerStatus = 'fallback';
      }
    }
    plannedEdits = edits;
    await logEventDoc({ type: 'generation_started', leadId });

    const { outputPhotoPath, durationMs, costEstimate, watermarkFailed } = await generateImage({
      inputPhotoPath: lead.originalPhotoPath,
      prompt: promptSnapshot,
      provider,
      attemptTimeoutMs,
      outputDir: `leads/${lead.ownerUid}/generated`,
      watermark: true,
    });
    const genId = randomUUID();
    await db.collection('generations').doc(genId).set(<GenerationRecord>{
      id: genId, leadId, source: 'funnel', styleSlug, recipeSnapshot,
      promptSnapshot, inputPhotoPath, outputPhotoPath,
      durationMs, costEstimate, status: 'success', watermarkFailed, createdAt: Date.now(),
      edits: plannedEdits, planner: plannerStatus,
    });
    await logEventDoc({ type: 'generation_completed', leadId, meta: { durationMs } });
    return {
      outputPhotoPath, costEstimate, durationMs, edits: plannedEdits, paint: walls.paint, walls: wallsChoice,
      ...(lang === 'fr' ? { editsDisplay } : {}),
      ...(changes.length ? { changes, changesLang: lang } : {}),
    };
  } catch (err) {
    try {
      const genId = randomUUID();
      await db.collection('generations').doc(genId).set(<GenerationRecord>{
        id: genId, leadId, source: 'funnel', styleSlug, recipeSnapshot,
        promptSnapshot, inputPhotoPath, durationMs: 0, costEstimate: 0,
        status: 'failed', error: String(err), createdAt: Date.now(),
        edits: plannedEdits, planner: plannerStatus,
      });
    } catch { /* recording the failure must not mask it */ }
    throw err;
  }
}

export async function runGeneration(leadId: string, provider?: GenerationProvider, planner?: LookPlanner) {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) return;

  // Hard requirement: runGeneration must NEVER throw (see onLeadPaid) — a
  // thrown error would strand a PAID lead at 'paid' with no admin signal.
  try {
    if (!lead.answers) throw new Error(`Lead ${leadId} is missing answers; cannot run generation`);
    const { outputPhotoPath, costEstimate, edits, editsDisplay, changes, changesLang, paint, walls } = await generateLook(leadId, lead, lead.answers, provider, undefined, planner);
    assertTransition(lead.status, 'generated');
    const now = Date.now();
    const look: Look = {
      imagePath: outputPhotoPath, styleSlug: lead.answers.styleSlug,
      colorMood: lead.answers.colorMood, createdAt: now, edits, paint, walls,
      ...(editsDisplay ? { editsDisplay } : {}),
      ...(changes ? { changes, changesLang } : {}),
    };
    await ref.update({
      status: 'generated',
      generatedImagePaths: [...lead.generatedImagePaths, outputPhotoPath],
      looks: [...(lead.looks ?? []), look],
      costEstimateTotal: lead.costEstimateTotal + costEstimate,
      'timestamps.generated': now, updatedAt: now,
    });
    // Only the FIRST successful preview emails the customer: `lead` is the
    // pre-run snapshot, so a regenerate/retry-after-success must not re-send.
    if (lead.generatedImagePaths.length === 0) {
      await sendResultReadyEmail(leadId, lead);
    }
  } catch (err) {
    // generateLook records its own failed GenerationRecord. If we never got
    // that far (no answers), record one here to keep the existing contract.
    // Direct update (no assertTransition) so this handler itself can't throw.
    try {
      if (!lead.answers) {
        const genId = randomUUID();
        await db.collection('generations').doc(genId).set(<GenerationRecord>{
          id: genId, leadId, source: 'funnel', styleSlug: 'unknown',
          recipeSnapshot: { description: '', materials: '', palette: '', furniture: '', avoid: '' },
          promptSnapshot: '', inputPhotoPath: lead.originalPhotoPath ?? '', durationMs: 0, costEstimate: 0,
          status: 'failed', error: String(err), createdAt: Date.now(),
        });
      }
      await ref.update({ status: 'failed', 'timestamps.failed': Date.now(), updatedAt: Date.now() });
    } catch { /* must not escape */ }
  }
}

/**
 * Firestore triggers are delivered at-least-once, so the same 'paid'
 * transition can invoke this handler more than once (e.g. a redelivery after
 * a transient error, or two near-simultaneous deliveries of the same
 * event). Without a guard, a redelivery would call runGeneration a second
 * time and append a second generated image / double the cost estimate.
 *
 * We claim the lead inside a Firestore transaction: it reads the *live*
 * document (not the trigger's before/after snapshot, which can be stale by
 * the time a redelivery runs) and only proceeds if the lead is still
 * 'paid' and hasn't already been claimed. Firestore serializes conflicting
 * transactions on the same document — if two claims race, only one commits
 * and the other's transaction retries against the now-claimed document and
 * bails out.
 */
async function claimLeadForGeneration(leadId: string): Promise<boolean> {
  const ref = db.collection('leads').doc(leadId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const lead = snap.data() as Lead | undefined;
    if (!lead || lead.status !== 'paid' || lead.generationClaimedAt) return false;
    tx.update(ref, { generationClaimedAt: Date.now() });
    return true;
  });
}

export async function handleLeadPaid(leadId: string): Promise<void> {
  const claimed = await claimLeadForGeneration(leadId);
  if (!claimed) return;
  await runGeneration(leadId);
}

// 180s: planner (≤20s) plus two image attempts (≤50s each), with room to record a failure.
export const onLeadPaid = onDocumentUpdated({ document: 'leads/{leadId}', timeoutSeconds: 180 }, async (event) => {
  const before = event.data?.before.data() as Lead | undefined;
  const after = event.data?.after.data() as Lead | undefined;
  if (before?.status !== 'paid' && after?.status === 'paid') {
    await handleLeadPaid(event.params.leadId);
  }
});
