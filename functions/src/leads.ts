import { randomUUID } from 'crypto';
import { parseLang, type Lang } from '../../src/i18n/lang';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from './admin';
import { assertOwner, assertOwnerOrToken } from './guards';
import { assertTransition } from '../../src/domain/leadStatus';
import { logEventDoc } from './events';
import { runGeneration } from './generation/runGeneration';
import { BOOKING_INTERESTS } from '../../src/domain/pass';
import { MAX_WALL_COLOUR } from '../../src/domain/paint';
import { MAX_INTAKE_TEXT } from '../../src/domain/intake';
import type { Lead, QuestionnaireAnswers } from '../../src/domain/types';

export async function createLeadDoc(ownerUid: string, lang: Lang = 'en') {
  const ref = db.collection('leads').doc();
  const now = Date.now();
  const leadToken = randomUUID();
  const lead: Lead = {
    id: ref.id, ownerUid, leadToken, status: 'captured',
    generatedImagePaths: [], costEstimateTotal: 0,
    timestamps: { captured: now }, createdAt: now, updatedAt: now, lang,
  };
  await ref.set(lead);
  return { leadId: ref.id, leadToken };
}

export const createLead = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  return createLeadDoc(req.auth.uid, parseLang(req.data?.lang));
});

const WALLS: unknown[] = ['style', 'keep', 'custom'];

/** The answers that reach the AI prompts as customer text: bounded and well-typed. */
function assertFreeTextAnswers(answers: QuestionnaireAnswers) {
  const a = (answers ?? {}) as unknown as Record<string, unknown>;
  const bad = (msg: string) => { throw new HttpsError('invalid-argument', msg); };
  if (a.walls !== undefined && !WALLS.includes(a.walls)) bad('Unknown walls choice');
  if (a.wallColour !== undefined && (typeof a.wallColour !== 'string' || a.wallColour.length > MAX_WALL_COLOUR)) {
    bad(`Wall colour must be text of at most ${MAX_WALL_COLOUR} characters`);
  }
  if (a.keep !== undefined && (typeof a.keep !== 'string' || a.keep.length > MAX_INTAKE_TEXT)) {
    bad(`Keep must be text of at most ${MAX_INTAKE_TEXT} characters`);
  }
}

/** Untrusted consent fields from the email step, plus the caller's IP. */
export interface LeadConsentInput {
  termsVersion?: unknown;
  termsLang?: unknown;
  lang?: unknown;
  marketingOptIn?: unknown;
  ip?: unknown;
}

/**
 * The consent record kept on the lead: which Terms of Use were agreed to,
 * when and from which IP, and whether the customer asked for styling-tip
 * emails (CASL needs proof of express consent and its date).
 */
function consentFields(c: LeadConsentInput, now: number): Partial<Lead> {
  const out: Partial<Lead> = {};
  if (typeof c.termsVersion === 'string' && c.termsVersion.length <= 40) {
    out.termsVersion = c.termsVersion;
    out.termsAcceptedAt = now;
    if (c.termsLang !== undefined) out.termsLang = parseLang(c.termsLang);
    if (typeof c.ip === 'string' && c.ip.length > 0 && c.ip.length <= 45) out.termsAcceptedIp = c.ip;
  }
  if (c.lang !== undefined) out.lang = parseLang(c.lang);
  if (c.marketingOptIn === true) {
    out.marketingOptIn = true;
    out.marketingOptInAt = now;
  } else if (c.marketingOptIn === false) {
    out.marketingOptIn = false;
  }
  return out;
}

/** The client's IP as seen by Google's front end (first x-forwarded-for hop). */
export function callerIp(req: { rawRequest?: { headers?: Record<string, unknown>; ip?: string } }): string | undefined {
  const fwd = req.rawRequest?.headers?.['x-forwarded-for'];
  const first = typeof fwd === 'string' ? fwd.split(',')[0].trim() : undefined;
  return first || req.rawRequest?.ip;
}

export async function updateLeadAnswersDoc(
  leadId: string,
  uid: string,
  answers: QuestionnaireAnswers,
  email: string,
  consent: LeadConsentInput = {},
) {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');
  assertOwner(uid, lead);
  assertFreeTextAnswers(answers);
  const now = Date.now();
  await ref.update({ answers, email, ...consentFields(consent, now), updatedAt: now });
  await logEventDoc({ type: 'email_captured', leadId });
  await logEventDoc({ type: 'questionnaire_completed', leadId, meta: { style: answers.styleSlug } });
}

export const updateLeadAnswers = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  await updateLeadAnswersDoc(req.data.leadId, req.auth.uid, req.data.answers, req.data.email, {
    termsVersion: req.data.termsVersion,
    marketingOptIn: req.data.marketingOptIn,
    termsLang: req.data.termsLang,
    lang: req.data.lang,
    ip: callerIp(req),
  });
  return { ok: true };
});

export async function attachPhotoDoc(leadId: string, uid: string, path: string): Promise<void> {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');
  assertOwner(uid, lead);
  await ref.update({ originalPhotoPath: path, updatedAt: Date.now() });
  await logEventDoc({ type: 'photo_uploaded', leadId });
}

export const attachPhoto = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  await attachPhotoDoc(req.data.leadId, req.auth.uid, req.data.path);
  return { ok: true };
});

function tokenArg(data: { leadToken?: unknown } | undefined): string | undefined {
  return typeof data?.leadToken === 'string' ? data.leadToken : undefined;
}

/** The customer switched language: later AI text and emails follow it. Owner, or the emailed-link token. */
export async function setLeadLangDoc(leadId: string, uid: string, lang: unknown, leadToken?: string): Promise<void> {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');
  assertOwnerOrToken(uid, lead, leadToken);
  await ref.update({ lang: parseLang(lang), updatedAt: Date.now() });
}

export const setLeadLang = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  await setLeadLangDoc(req.data.leadId, req.auth.uid, req.data.lang, tokenArg(req.data));
  return { ok: true };
});

export async function submitFeedbackDoc(
  leadId: string,
  uid: string,
  rating: number,
  feedback: string,
  leadToken?: string
): Promise<void> {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');
  assertOwnerOrToken(uid, lead, leadToken);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpsError('invalid-argument', 'Rating must be a whole number from 1 to 5.');
  }
  assertTransition(lead.status, 'rated');
  const now = Date.now();
  await ref.update({ rating, feedback, status: 'rated', 'timestamps.rated': now, updatedAt: now });
  await logEventDoc({ type: 'result_rated', leadId, meta: { rating } });
}

export const submitFeedback = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  await submitFeedbackDoc(req.data.leadId, req.auth.uid, req.data.rating, req.data.feedback, tokenArg(req.data));
  return { ok: true };
});

export async function submitBookingDoc(
  leadId: string,
  uid: string,
  booking: NonNullable<Lead['booking']>,
  leadToken?: string
): Promise<void> {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');
  assertOwnerOrToken(uid, lead, leadToken);
  if (booking.interest !== undefined && !BOOKING_INTERESTS.includes(booking.interest)) {
    throw new HttpsError('invalid-argument', 'Unknown booking interest');
  }
  assertTransition(lead.status, 'booked');
  const now = Date.now();
  await ref.update({ booking, status: 'booked', 'timestamps.booked': now, updatedAt: now });
  await logEventDoc({ type: 'booking_submitted', leadId });
}

export const submitBooking = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  await submitBookingDoc(req.data.leadId, req.auth.uid, req.data.booking, tokenArg(req.data));
  return { ok: true };
});

export async function regenerateDoc(
  leadId: string,
  uid: string,
  opts?: { isAdmin?: boolean }
): Promise<void> {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');

  if (opts?.isAdmin) {
    // Admins may re-run a failed generation too, but never a lead that's
    // been paid/booked but not yet generated, or already booked.
    if (lead.status !== 'generated' && lead.status !== 'rated' && lead.status !== 'failed') {
      throw new HttpsError('failed-precondition', 'Regeneration is only available after your first design is ready.');
    }
    await runGeneration(leadId);
    return;
  }

  assertOwner(uid, lead);
  // Owners may only retry a FAILED first preview (WaitScreen "Try again").
  // Trying new looks on a successful lead goes through `restyle` and the
  // Room Pass, which replaced the old one-free-regenerate rule.
  if (lead.status !== 'failed') {
    throw new HttpsError('failed-precondition', 'Use a restyle from your Room Pass to try another look.');
  }
  await runGeneration(leadId);
}

export const regenerate = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  const isAdmin = req.auth.token?.admin === true;
  await regenerateDoc(req.data.leadId, req.auth.uid, { isAdmin });
  return { ok: true };
});
