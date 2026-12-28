import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, storage } from './admin';
import { assertOwner } from './guards';
import { loadConfig } from './config';
import { logEventDoc } from './events';
import { FieldValue } from 'firebase-admin/firestore';
import { readRoom, geminiTextModel, ROOM_READ_TIMEOUT_MS } from './generation/planner';
import { validateIntake } from '../../src/domain/intake';
import { MOCK_ROOM_READ, MOCK_NOTES_FR } from '../../src/domain/roomRead';
import type { Lang } from '../../src/i18n/lang';
import type { Lead, RoomIntake, RoomRead } from '../../src/domain/types';

const DAY_MS = 24 * 3600_000;
/** Free Gemini room reads per signed-in (anonymous) user per rolling 24 hours. */
export const ROOM_READS_PER_DAY = 3;

type Photo = { bytes: Buffer; mimeType: string };
type ReadRoomFn = (photo: Photo, intake: RoomIntake | undefined, lang: Lang) => Promise<Omit<RoomRead, 'createdAt'>>;

async function ownedLead(leadId: string, uid: string) {
  const ref = db.collection('leads').doc(leadId);
  const lead = (await ref.get()).data() as Lead | undefined;
  if (!lead) throw new HttpsError('not-found', 'Lead not found');
  assertOwner(uid, lead);
  return { ref, lead };
}

export async function saveIntakeDoc(leadId: string, uid: string, raw: unknown): Promise<void> {
  const { ref } = await ownedLead(leadId, uid);
  let intake: RoomIntake;
  try {
    intake = validateIntake(raw);
  } catch (err) {
    throw new HttpsError('invalid-argument', (err as Error).message);
  }
  await ref.update({ intake, updatedAt: Date.now() });
  await logEventDoc({ type: 'intake_completed', leadId, meta: { challenges: intake.challenges.length } });
}

/** How long a started Gemini read blocks a second one (its 30s limit plus slack). */
const PENDING_MS = ROOM_READ_TIMEOUT_MS + 15_000;
const POLL_MS = 500;

type Claim = { kind: 'done'; roomRead: RoomRead } | { kind: 'wait' } | { kind: 'run' };

/**
 * In one transaction: return a finished read, or see that another call is
 * already reading, or reserve a cap slot and mark the read as in progress.
 * Concurrent opens of the step (refresh, two tabs, StrictMode) cost one call.
 */
async function claimRoomRead(ref: FirebaseFirestore.DocumentReference, uid: string, now: number): Promise<Claim> {
  const usageRef = db.collection('roomReadUsage').doc(uid);
  return db.runTransaction(async (tx): Promise<Claim> => {
    const [leadSnap, usageSnap] = await Promise.all([tx.get(ref), tx.get(usageRef)]);
    const live = leadSnap.data() as Lead;
    if (live.roomRead && !live.roomRead.mock) return { kind: 'done', roomRead: live.roomRead };
    if (live.roomReadPendingAt && now - live.roomReadPendingAt < PENDING_MS) return { kind: 'wait' };
    const times = ((usageSnap.data()?.times ?? []) as number[]).filter((t) => t > now - DAY_MS);
    if (times.length >= ROOM_READS_PER_DAY) {
      throw new HttpsError('resource-exhausted', 'Free room reads are used up for today.', { reason: 'room_reads_used' });
    }
    tx.set(usageRef, { times: [...times, now] });
    tx.update(ref, { roomReadPendingAt: now });
    return { kind: 'run' };
  });
}

/** Waits for the call that is already reading this room, instead of paying for a second read. */
async function waitForRoomRead(ref: FirebaseFirestore.DocumentReference): Promise<RoomRead> {
  const deadline = Date.now() + PENDING_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    const lead = (await ref.get()).data() as Lead;
    if (lead.roomRead && !lead.roomRead.mock) return lead.roomRead;
    if (!lead.roomReadPendingAt) break; // the other call failed
  }
  throw new HttpsError('unavailable', 'The room read is not available right now.', { reason: 'room_read_unavailable' });
}

export async function getRoomReadDoc(
  leadId: string, uid: string, deps: { readRoom?: ReadRoomFn; now?: number } = {},
): Promise<RoomRead> {
  const { ref, lead } = await ownedLead(leadId, uid);
  const cfg = await loadConfig();
  const apiKey = process.env.GEMINI_API_KEY;
  const geminiOn = cfg.generationMode === 'gemini' && Boolean(apiKey);
  // Sample notes saved in mock mode are replaced by a real read once Gemini is on.
  if (lead.roomRead && !(lead.roomRead.mock && geminiOn)) return lead.roomRead;
  if (!lead.originalPhotoPath) throw new HttpsError('failed-precondition', 'Upload a photo first');
  const now = deps.now ?? Date.now();
  const lang: Lang = lead.lang === 'fr' ? 'fr' : 'en';

  if (!geminiOn) {
    const roomRead: RoomRead = { ...MOCK_ROOM_READ, ...(lang === 'fr' ? { notesDisplay: MOCK_NOTES_FR } : {}), lang, createdAt: now, mock: true };
    await ref.update({ roomRead, updatedAt: Date.now() });
    await logEventDoc({ type: 'room_read_shown', leadId });
    return roomRead;
  }

  const claim = await claimRoomRead(ref, uid, now);
  if (claim.kind === 'done') return claim.roomRead;
  if (claim.kind === 'wait') return waitForRoomRead(ref);

  let roomRead: RoomRead;
  try {
    const file = storage.bucket().file(lead.originalPhotoPath);
    const [[bytes], [meta]] = await Promise.all([file.download(), file.getMetadata()]);
    const photo = { bytes, mimeType: meta.contentType ?? 'image/jpeg' };
    const run: ReadRoomFn = deps.readRoom ?? (async (p, i, l) => readRoom(await geminiTextModel(apiKey!), p, i, l));
    roomRead = { ...(await run(photo, lead.intake, lang)), lang, createdAt: now };
  } catch (err) {
    console.error(`getRoomRead: room read failed for lead ${leadId}`, err);
    await ref.update({ roomReadPendingAt: FieldValue.delete() }).catch(() => {});
    throw new HttpsError('unavailable', 'The room read is not available right now.', { reason: 'room_read_unavailable' });
  }
  await ref.update({ roomRead, roomReadPendingAt: FieldValue.delete(), updatedAt: Date.now() });
  await logEventDoc({ type: 'room_read_shown', leadId });
  return roomRead;
}

export const saveIntake = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  await saveIntakeDoc(req.data?.leadId, req.auth.uid, req.data?.intake);
  return { ok: true };
});

export const getRoomRead = onCall({ timeoutSeconds: 60 }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign-in required');
  return getRoomReadDoc(req.data?.leadId, req.auth.uid);
});
