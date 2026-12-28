import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { db, storage } from './admin';
import { createLeadDoc } from './leads';
import { saveIntakeDoc, getRoomReadDoc, ROOM_READS_PER_DAY } from './roomRead';
import { MOCK_ROOM_READ } from '../../src/domain/roomRead';
import { MOCK_NOTES_FR } from '../../src/domain/roomRead';
import type { Lead, RoomRead } from '../../src/domain/types';

const notes = [1, 2, 3].map((n) => ({ title: `Gemini T${n}`, detail: `D${n}` }));
const read = async (id: string) => (await db.collection('leads').doc(id).get()).data() as Lead;

async function leadWithPhoto(uid: string) {
  const { leadId } = await createLeadDoc(uid);
  const path = `leads/${uid}/${leadId}/original.jpg`;
  await storage.bucket().file(path).save(Buffer.from('fakejpeg'), { contentType: 'image/jpeg' });
  await db.collection('leads').doc(leadId).update({ originalPhotoPath: path });
  return leadId;
}

function counter() {
  let calls = 0;
  const seen: unknown[] = [];
  return {
    get calls() { return calls; },
    seen,
    readRoom: async (photo: { bytes: Buffer; mimeType: string }, intake?: unknown) => {
      calls++;
      seen.push({ photo, intake });
      return { roomType: 'kitchen', fixed: ['island'], notes };
    },
  };
}

const setMode = (generationMode: 'mock' | 'gemini') => db.collection('config').doc('app').set({ generationMode }, { merge: true });

beforeEach(async () => { await setMode('mock'); });
afterEach(() => { delete process.env.GEMINI_API_KEY; });

describe('saveIntakeDoc', () => {
  it('saves a valid intake and logs intake_completed', async () => {
    const { leadId } = await createLeadDoc('i1');
    await saveIntakeDoc(leadId, 'i1', { challenges: ['dark', 'layout'], change: '  brighter  ', keep: '' });
    expect((await read(leadId)).intake).toEqual({ challenges: ['dark', 'layout'], change: 'brighter' });
    const ev = await db.collection('events').where('leadId', '==', leadId).where('type', '==', 'intake_completed').get();
    expect(ev.docs[0].data().meta).toEqual({ challenges: 2 });
  });
  it('rejects an unknown challenge, 3 challenges and 501-char text', async () => {
    const { leadId } = await createLeadDoc('i2');
    await expect(saveIntakeDoc(leadId, 'i2', { challenges: ['nope'] })).rejects.toMatchObject({ code: 'invalid-argument' });
    await expect(saveIntakeDoc(leadId, 'i2', { challenges: ['dark', 'layout', 'small'] })).rejects.toMatchObject({ code: 'invalid-argument' });
    await expect(saveIntakeDoc(leadId, 'i2', { challenges: [], change: 'x'.repeat(501) })).rejects.toMatchObject({ code: 'invalid-argument' });
    expect((await read(leadId)).intake).toBeUndefined();
  });
  it('rejects a non-owner', async () => {
    const { leadId } = await createLeadDoc('i3');
    await expect(saveIntakeDoc(leadId, 'other', { challenges: [] })).rejects.toMatchObject({ code: 'permission-denied' });
  });
});

describe('getRoomReadDoc', () => {
  it('returns mock notes in mock mode without using the cap', async () => {
    const id = await leadWithPhoto('m1');
    const r = await getRoomReadDoc(id, 'm1');
    expect(r.notes).toEqual(MOCK_ROOM_READ.notes);
    expect(r.mock).toBe(true);
    expect((await read(id)).roomRead?.notes).toEqual(MOCK_ROOM_READ.notes);
    expect((await db.collection('roomReadUsage').doc('m1').get()).exists).toBe(false);
    const ev = await db.collection('events').where('leadId', '==', id).where('type', '==', 'room_read_shown').get();
    expect(ev.size).toBe(1);
  });
  it('rejects a non-owner', async () => {
    const id = await leadWithPhoto('m2');
    await expect(getRoomReadDoc(id, 'other')).rejects.toMatchObject({ code: 'permission-denied' });
  });
  it('fails without a photo', async () => {
    const { leadId } = await createLeadDoc('m3');
    await expect(getRoomReadDoc(leadId, 'm3')).rejects.toMatchObject({ code: 'failed-precondition' });
  });

  describe('gemini mode', () => {
    beforeEach(async () => { await setMode('gemini'); process.env.GEMINI_API_KEY = 'test-key'; });

    it('reads the photo with the intake and saves the notes', async () => {
      const id = await leadWithPhoto('g0');
      await saveIntakeDoc(id, 'g0', { challenges: ['dark'] });
      const fake = counter();
      const r = await getRoomReadDoc(id, 'g0', { readRoom: fake.readRoom });
      expect(r.notes).toEqual(notes);
      expect(typeof r.createdAt).toBe('number');
      expect(fake.seen[0]).toEqual({ photo: { bytes: Buffer.from('fakejpeg'), mimeType: 'image/jpeg' }, intake: { challenges: ['dark'] } });
      expect((await read(id)).roomRead).toEqual(r);
    });
    it('returns the saved room read without calling the model again', async () => {
      const id = await leadWithPhoto('g1');
      const fake = counter();
      const first = await getRoomReadDoc(id, 'g1', { readRoom: fake.readRoom });
      const second = await getRoomReadDoc(id, 'g1', { readRoom: fake.readRoom });
      expect(second).toEqual(first);
      expect(fake.calls).toBe(1);
    });
    it('refuses a 4th Gemini room read in 24 hours for the same user', async () => {
      const fake = counter();
      const now = Date.now();
      for (let i = 0; i < ROOM_READS_PER_DAY; i++) {
        await getRoomReadDoc(await leadWithPhoto('g2'), 'g2', { readRoom: fake.readRoom, now: now + i });
      }
      const fourth = await leadWithPhoto('g2');
      await expect(getRoomReadDoc(fourth, 'g2', { readRoom: fake.readRoom, now: now + 10 })).rejects.toMatchObject({ code: 'resource-exhausted', details: { reason: 'room_reads_used' } });
      expect(fake.calls).toBe(3);
      expect((await read(fourth)).roomRead).toBeUndefined();
    });
    it('allows a read again after 24 hours', async () => {
      const fake = counter();
      const now = Date.now();
      for (let i = 0; i < ROOM_READS_PER_DAY; i++) {
        await getRoomReadDoc(await leadWithPhoto('g3'), 'g3', { readRoom: fake.readRoom, now });
      }
      const later = await getRoomReadDoc(await leadWithPhoto('g3'), 'g3', { readRoom: fake.readRoom, now: now + 24 * 3600_000 + 1 });
      expect(later.notes).toEqual(notes);
      expect((await db.collection('roomReadUsage').doc('g3').get()).data()!.times).toEqual([now + 24 * 3600_000 + 1]);
    });
    it('spends one model call and one cap slot when the step is opened twice at once', async () => {
      const id = await leadWithPhoto('g5');
      let calls = 0;
      const slow = async () => { calls++; await new Promise((r) => setTimeout(r, 400)); return { roomType: 'room', fixed: [], notes }; };
      const [a, b] = await Promise.all([
        getRoomReadDoc(id, 'g5', { readRoom: slow }),
        getRoomReadDoc(id, 'g5', { readRoom: slow }),
      ]);
      expect(calls).toBe(1);
      expect(a).toEqual(b);
      expect((await db.collection('roomReadUsage').doc('g5').get()).data()!.times).toHaveLength(1);
      expect((await read(id)).roomReadPendingAt).toBeUndefined();
    }, 20_000); // the waiting call polls every 500ms: allow for a loaded emulator during the full suite
    it('clears the in-progress marker when the model fails, so a retry can run', async () => {
      const id = await leadWithPhoto('g6');
      await expect(getRoomReadDoc(id, 'g6', { readRoom: async () => { throw new Error('boom'); } })).rejects.toMatchObject({ code: 'unavailable' });
      expect((await read(id)).roomReadPendingAt).toBeUndefined();
      const fake = counter();
      expect((await getRoomReadDoc(id, 'g6', { readRoom: fake.readRoom })).notes).toEqual(notes);
    });
    it('re-reads a lead whose cached notes came from mock mode', async () => {
      const id = await leadWithPhoto('g7');
      await db.collection('leads').doc(id).update({ roomRead: { ...MOCK_ROOM_READ, createdAt: 1, mock: true } });
      const fake = counter();
      const r = await getRoomReadDoc(id, 'g7', { readRoom: fake.readRoom });
      expect(fake.calls).toBe(1);
      expect(r.notes).toEqual(notes);
      expect(r.mock).toBeUndefined();
    });
    it('maps a model error to unavailable', async () => {
      const id = await leadWithPhoto('g4');
      const boom = async (): Promise<Omit<RoomRead, 'createdAt'>> => { throw new Error('room read timed out'); };
      await expect(getRoomReadDoc(id, 'g4', { readRoom: boom })).rejects.toMatchObject({ code: 'unavailable', details: { reason: 'room_read_unavailable' } });
      expect((await read(id)).roomRead).toBeUndefined();
    });
  });
});

describe('getRoomReadDoc in French', () => {
  async function frenchLead(uid: string) {
    const id = await leadWithPhoto(uid);
    await db.collection('leads').doc(id).update({ lang: 'fr' });
    return id;
  }

  it("a French lead's room read saves lang fr and French notesDisplay (mock mode)", async () => {
    const id = await frenchLead('fr-m1');
    const r = await getRoomReadDoc(id, 'fr-m1');
    expect(r.lang).toBe('fr');
    expect(r.notesDisplay).toEqual(MOCK_NOTES_FR);
    expect(r.notes).toEqual(MOCK_ROOM_READ.notes);
    expect((await read(id)).roomRead?.notesDisplay).toEqual(MOCK_NOTES_FR);
  });

  it('an English lead gets no notesDisplay', async () => {
    const id = await leadWithPhoto('en-m1');
    const r = await getRoomReadDoc(id, 'en-m1');
    expect(r).not.toHaveProperty('notesDisplay');
    expect(r.lang).toBe('en');
  });

  it('passes the lead language to the Gemini read and saves its French notes', async () => {
    await setMode('gemini');
    process.env.GEMINI_API_KEY = 'test-key';
    const id = await frenchLead('fr-g1');
    const langs: unknown[] = [];
    const notesDisplay = notes.map((n) => ({ title: `${n.title} fr`, detail: `${n.detail} fr` }));
    const r = await getRoomReadDoc(id, 'fr-g1', {
      readRoom: async (_p, _i, lang) => { langs.push(lang); return { roomType: 'kitchen', fixed: [], notes, notesDisplay }; },
    });
    expect(langs).toEqual(['fr']);
    expect(r.notesDisplay).toEqual(notesDisplay);
    expect(r.lang).toBe('fr');
  });
});
