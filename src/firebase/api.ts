import { httpsCallable } from 'firebase/functions';
import { collection, doc, getDoc, getDocs, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, functions, storage } from './client';
import type {
  AnalyticsEventType,
  AnalyticsSummary,
  AppConfig,
  Lead,
  QuestionnaireAnswers,
  RoomIntake,
  RoomRead,
  Style,
  StyleRecipe,
  TokenResult,
} from '../domain/types';
import { DEFAULT_CONFIG } from '../config/defaultConfig';
import type { Lang } from '../i18n/lang';

type Ok = { ok: true };

/**
 * `config/app` is world-readable per firestore.rules. Falls back to
 * DEFAULT_CONFIG if the document hasn't been seeded yet.
 */
export async function fetchAppConfig(): Promise<AppConfig> {
  const snap = await getDoc(doc(db, 'config', 'app'));
  // Field-merge over the defaults so a doc written before a newer field
  // existed (e.g. the Room Pass settings) doesn't surface `undefined` in the UI.
  return snap.exists() ? { ...DEFAULT_CONFIG, ...(snap.data() as Partial<AppConfig>) } : DEFAULT_CONFIG;
}

/**
 * `styles` is world-readable per firestore.rules. Fetches active styles
 * ordered by sortOrder. If the compound where+orderBy query ever needs a
 * composite index that isn't provisioned (e.g. a fresh emulator), fall back
 * to filtering client-side and sorting in JS.
 */
export async function fetchActiveStyles(): Promise<Style[]> {
  try {
    const q = query(collection(db, 'styles'), where('active', '==', true), orderBy('sortOrder'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Style);
  } catch {
    const snap = await getDocs(collection(db, 'styles'));
    return snap.docs
      .map((d) => d.data() as Style)
      .filter((s) => s.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
}

export async function apiCreateLead(lang: Lang = 'en'): Promise<{ leadId: string; leadToken: string }> {
  const fn = httpsCallable<{ lang: Lang }, { leadId: string; leadToken: string }>(functions, 'createLead');
  const res = await fn({ lang });
  return res.data;
}

/** The customer switched language on a screen that knows their lead (owner, or emailed-link token). */
export async function apiSetLeadLang(leadId: string, lang: Lang, leadToken?: string): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string; lang: Lang; leadToken?: string }, Ok>(functions, 'setLeadLang');
  return (await fn({ leadId, lang, ...(leadToken ? { leadToken } : {}) })).data;
}

/** What the customer agreed to at the email step. */
export interface LeadConsent {
  termsVersion: string;
  marketingOptIn: boolean;
  termsLang: Lang;
  lang: Lang;
}

export async function apiUpdateLeadAnswers(
  leadId: string,
  answers: QuestionnaireAnswers,
  email: string,
  consent?: LeadConsent,
): Promise<Ok> {
  const fn = httpsCallable<
    { leadId: string; answers: QuestionnaireAnswers; email: string } & Partial<LeadConsent>,
    Ok
  >(functions, 'updateLeadAnswers');
  const res = await fn({ leadId, answers, email, ...consent });
  return res.data;
}

export async function apiStartCheckout(leadId: string): Promise<{ checkoutUrl: string }> {
  const fn = httpsCallable<{ leadId: string }, { checkoutUrl: string }>(functions, 'startCheckout');
  const res = await fn({ leadId });
  return res.data;
}

export async function apiConfirmPaymentMock(leadId: string, sessionId: string): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string; sessionId: string }, Ok>(
    functions,
    'confirmPaymentMock'
  );
  const res = await fn({ leadId, sessionId });
  return res.data;
}

export async function apiAttachPhoto(leadId: string, path: string): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string; path: string }, Ok>(functions, 'attachPhoto');
  const res = await fn({ leadId, path });
  return res.data;
}

export async function apiSaveIntake(leadId: string, intake: RoomIntake): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string; intake: RoomIntake }, Ok>(functions, 'saveIntake');
  const res = await fn({ leadId, intake });
  return res.data;
}

export async function apiGetRoomRead(leadId: string): Promise<RoomRead> {
  const fn = httpsCallable<{ leadId: string }, RoomRead>(functions, 'getRoomRead');
  const res = await fn({ leadId });
  return res.data;
}

export async function apiSubmitFeedback(
  leadId: string,
  rating: number,
  feedback: string,
  leadToken?: string
): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string; rating: number; feedback: string; leadToken?: string }, Ok>(
    functions,
    'submitFeedback'
  );
  const res = await fn({ leadId, rating, feedback, ...(leadToken ? { leadToken } : {}) });
  return res.data;
}

export async function apiSubmitBooking(
  leadId: string,
  booking: NonNullable<Lead['booking']>,
  leadToken?: string
): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string; booking: NonNullable<Lead['booking']>; leadToken?: string }, Ok>(
    functions,
    'submitBooking'
  );
  const res = await fn({ leadId, booking, ...(leadToken ? { leadToken } : {}) });
  return res.data;
}

export async function apiRegenerate(leadId: string): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string }, Ok>(functions, 'regenerate');
  const res = await fn({ leadId });
  return res.data;
}

/** Longer than the restyle function's 180 s server timeout, so the client never gives up first. */
export const RESTYLE_CLIENT_TIMEOUT_MS = 190_000;

export async function apiRestyle(
  leadId: string,
  styleSlug: string,
  colorMood: string,
  leadToken?: string,
): Promise<{ imagePath: string; restylesLeft: number }> {
  const fn = httpsCallable<
    { leadId: string; styleSlug: string; colorMood: string; leadToken?: string },
    { imagePath: string; restylesLeft: number }
  >(functions, 'restyle', { timeout: RESTYLE_CLIENT_TIMEOUT_MS });
  return (await fn({ leadId, styleSlug, colorMood, ...(leadToken ? { leadToken } : {}) })).data;
}

export async function apiLogEvent(
  type: AnalyticsEventType,
  leadId?: string,
  meta?: Record<string, string | number | boolean>
): Promise<void> {
  // Analytics is best-effort: a logging failure must never reject into the
  // caller (many call sites are fire-and-forget) or break the funnel.
  try {
    const fn = httpsCallable<
      { type: AnalyticsEventType; leadId?: string; meta?: Record<string, string | number | boolean> },
      Ok
    >(functions, 'logEvent');
    await fn({ type, leadId, meta });
  } catch {
    // swallow — event logging is non-critical
  }
}

/**
 * Wraps the `getResultByToken` callable (functions/src/result.ts) — the
 * cross-device "emailed link" read path. Requires no auth: the opaque
 * `leadToken` (mailed to the customer alongside the leadId) is the
 * credential, since a result link opened on a new device gets a fresh
 * anonymous uid that wouldn't otherwise satisfy the lead's ownership rule.
 * Returns already-resolved download URLs (not Storage paths) — the callable
 * resolves them server-side with the Admin SDK, since the fresh anonymous
 * uid on a new device can't satisfy storage.rules to resolve them itself via
 * `getImageUrl`.
 */
export async function apiGetResultByToken(
  leadId: string,
  leadToken: string
): Promise<TokenResult> {
  const fn = httpsCallable<
    { leadId: string; leadToken: string },
    TokenResult
  >(functions, 'getResultByToken');
  const res = await fn({ leadId, leadToken });
  return res.data;
}

export function watchLead(leadId: string, cb: (lead: Lead | undefined) => void): () => void {
  return onSnapshot(doc(db, 'leads', leadId), (snap) => {
    cb(snap.exists() ? (snap.data() as Lead) : undefined);
  });
}

/**
 * One-shot read of a lead doc. Per firestore.rules the owner (matching
 * `ownerUid`) or an admin may read a lead directly.
 */
export async function fetchLead(leadId: string): Promise<Lead | undefined> {
  const snap = await getDoc(doc(db, 'leads', leadId));
  return snap.exists() ? (snap.data() as Lead) : undefined;
}

/**
 * Admin-only: fetches every lead, newest first. Per firestore.rules the
 * `admin` custom claim allows reading all `leads` docs (a non-admin's
 * request would be denied).
 */
export async function fetchAllLeads(): Promise<Lead[]> {
  const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Lead);
}

/**
 * Resolves a Storage path (e.g. a lead's original/generated photo) to a
 * viewable download URL. Works against both the emulator and production.
 */
export async function getImageUrl(path: string): Promise<string> {
  return getDownloadURL(ref(storage, path));
}

/**
 * Writes to a lead-scoped path (`leads/{uid}/{leadId}/original.{ext}`) rather
 * than a fixed `leads/{uid}/original.{ext}` path. The anonymous auth uid
 * persists across browser sessions, so a repeat visitor running the funnel
 * again would otherwise collide with their previous upload — and
 * `storage.rules` denies `update`, so the second upload would fail outright.
 */
export async function uploadOriginalPhoto(uid: string, leadId: string, file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || '').toLowerCase() || 'jpg';
  const path = `leads/${uid}/${leadId}/original.${ext}`;
  await uploadBytes(ref(storage, path), file);
  return path;
}

export async function apiAdminSaveStyle(style: Style): Promise<Ok> {
  const fn = httpsCallable<{ style: Style }, Ok>(functions, 'adminSaveStyle');
  return (await fn({ style })).data;
}

export async function apiAdminDeleteStyle(slug: string): Promise<Ok> {
  const fn = httpsCallable<{ slug: string }, Ok>(functions, 'adminDeleteStyle');
  return (await fn({ slug })).data;
}

export async function fetchStyle(slug: string): Promise<Style | undefined> {
  const snap = await getDoc(doc(db, 'styles', slug));
  return snap.exists() ? (snap.data() as Style) : undefined;
}

export async function fetchAllStyles(): Promise<Style[]> {
  const snap = await getDocs(query(collection(db, 'styles'), orderBy('sortOrder')));
  return snap.docs.map((d) => d.data() as Style);
}

/**
 * Wraps the `adminUpdateConfig` callable (functions/src/admin/config.ts).
 * The callable merges `patch` onto the existing `config/app` doc (creating it
 * from DEFAULT_CONFIG if missing) after server-side validation, so callers
 * only need to send the fields that changed.
 */
export async function apiAdminUpdateConfig(patch: Partial<AppConfig>): Promise<Ok> {
  const fn = httpsCallable<{ patch: Partial<AppConfig> }, Ok>(functions, 'adminUpdateConfig');
  return (await fn({ patch })).data;
}

/**
 * Wraps the `adminGetAnalytics` callable (functions/src/admin/analytics.ts),
 * which aggregates leads + generations into a funnel/revenue/style summary.
 */
export async function apiAdminMarkPerkRedeemed(leadId: string): Promise<Ok> {
  const fn = httpsCallable<{ leadId: string }, Ok>(functions, 'adminMarkPerkRedeemed');
  return (await fn({ leadId })).data;
}

export async function apiAdminRestoreRestyle(leadId: string): Promise<{ ok: true; restylesUsed: number }> {
  const fn = httpsCallable<{ leadId: string }, { ok: true; restylesUsed: number }>(functions, 'adminRestoreRestyle');
  return (await fn({ leadId })).data;
}

export async function apiAdminGetAnalytics(): Promise<AnalyticsSummary> {
  const fn = httpsCallable<void, AnalyticsSummary>(functions, 'adminGetAnalytics');
  return (await fn()).data;
}

export async function uploadAdminImage(path: string, file: File): Promise<string> {
  await uploadBytes(ref(storage, path), file);
  return path;
}

export interface AdminTestBenchGenerateInput {
  inputPhotoPath: string;
  styleSlug?: string;
  inlineRecipe?: StyleRecipe;
  styleName?: string;
  answers?: Partial<QuestionnaireAnswers>;
}

/**
 * Wraps the `adminTestBenchGenerate` callable (functions/src/admin/testbench.ts).
 * Either `styleSlug` (spot-check a published style) or both `inlineRecipe` and
 * `styleName` (try an unsaved recipe tweak) must be supplied — the callable
 * validates this server-side and throws `invalid-argument` otherwise.
 */
export async function apiAdminTestBenchGenerate(
  input: AdminTestBenchGenerateInput
): Promise<{ generationId: string; outputPhotoPath: string }> {
  const fn = httpsCallable<
    AdminTestBenchGenerateInput,
    { generationId: string; outputPhotoPath: string }
  >(functions, 'adminTestBenchGenerate');
  const res = await fn(input);
  return res.data;
}
