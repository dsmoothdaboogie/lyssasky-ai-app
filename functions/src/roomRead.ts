import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, storage } from './admin';
import { assertOwner } from './guards';
import { loadConfig } from './config';
import { logEventDoc } from './events';
import { readRoom, geminiTextModel } from './generation/planner';
import { validateIntake } from '../../src/domain/intake';
import { MOCK_ROOM_READ } from '../../src/domain/roomRead';
import type { Lead, RoomIntake, RoomRead } from '../../src/domain/types';

const DAY_MS = 24 * 3600_000;
/** Free Gemini room reads per signed-in (anonymous) user per rolling 24 hours. */
export const ROOM_READS_PER_DAY = 3;

type Photo = { bytes: Buffer; mimeType: string };
type ReadRoomFn = (photo: Photo, intake?: RoomIntake) => Promise<Omit<RoomRead, 'createdAt'>>;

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

/** Records one Gemini room read for `uid`, or refuses when the 24-hour cap is used up. */
async function reserveRoomRead(uid: string, now: number): Promise<void> {
  const ref = db.collection('roomReadUsage').doc(uid);
  await db.runTransaction(async (tx) => {
    const times = (((await tx.get(ref)).data()?.times ?? []) as number[]).filter((t) => t > now - DAY_MS);
    if (times.length >= ROOM_READS_PER_DAY) {
      throw new HttpsError('resource-exhausted', 'Free room reads are used up for today.');
    }
    tx.set(ref, { times: [...times, now] });
  });
}

export async function getRoomReadDoc(
  leadId: string, uid: string, deps: { readRoom?: ReadRoomFn; now?: number } = {},
): Promise<RoomRead> {
  const { ref, lead } = await ownedLead(leadId, uid);
  if (lead.roomRead) return lead.roomRead;
  if (!lead.originalPhotoPath) throw new HttpsError('failed-precondition', 'Upload a photo first');

  const now = deps.now ?? Date.now();
  const cfg = await loadConfig();
  const apiKey = process.env.GEMINI_API_KEY;
  let result: Omit<RoomRead, 'createdAt'>;
  if (cfg.generationMode === 'gemini' && apiKey) {
    await reserveRoomRead(uid, now);
    const file = storage.bucket().file(lead.originalPhotoPath);
    const [[bytes], [meta]] = await Promise.all([file.download(), file.getMetadata()]);
    const photo = { bytes, mimeType: meta.contentType ?? 'image/jpeg' };
    try {
      const run: ReadRoomFn = deps.readRoom ?? (async (p, i) => readRoom(await geminiTextModel(apiKey), p, i));
      result = await run(photo, lead.intake);
    } catch (err) {
      console.error(`getRoomRead: room read failed for lead ${leadId}`, err);
      throw new HttpsError('unavailable', 'The room read is not available right now.');
    }
  } else {
    result = MOCK_ROOM_READ;
  }
  const roomRead: RoomRead = { ...result, createdAt: now };
  await ref.update({ roomRead, updatedAt: Date.now() });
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
