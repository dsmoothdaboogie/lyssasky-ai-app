import { describe, it, expect } from 'vitest';
import { db, storage } from './admin';
import { getResultByTokenDoc } from './result';
import { createLeadDoc } from './leads';
import type { Lead } from '../../src/domain/types';

async function seedLead(id: string, overrides: Partial<Lead> = {}): Promise<void> {
  const lead: Lead = {
    id, ownerUid: 'u1', leadToken: 't1', status: 'generated',
    generatedImagePaths: ['leads/u1/generated/1.png'],
    costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    ...overrides,
  };
  await db.collection('leads').doc(id).set(lead);
}

describe('getResultByTokenDoc', () => {
  it('token result includes the room read, challenges and look edits', async () => {
    const ref = db.collection('leads').doc();
    const roomRead = { roomType: 'kitchen', fixed: ['island'], notes: [1, 2, 3].map((n) => ({ title: `T${n}`, detail: `D${n}` })), createdAt: 5 };
    const paint = { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft', role: 'main' as const };
    await seedLead(ref.id, {
      intake: { challenges: ['dark', 'small'], change: 'private text' },
      roomRead,
      looks: [{ imagePath: 'leads/u1/generated/1.png', styleSlug: 'japandi', colorMood: 'warm_cozy', createdAt: 1, edits: ['Add a lamp.'], paint, walls: 'style' }],
    });
    await storage.bucket().file('leads/u1/generated/1.png').save(Buffer.from('fakepng'), { contentType: 'image/png' });
    const result = await getResultByTokenDoc(ref.id, 't1');
    expect(result.roomRead).toEqual(roomRead);
    expect(result.challenges).toEqual(['dark', 'small']);
    expect(result.looks[0]).toMatchObject({ edits: ['Add a lamp.'], paint });
    expect(JSON.stringify(result)).not.toContain('private text');
  });

  it('token result for a legacy lead has no room read and no challenges', async () => {
    const ref = db.collection('leads').doc();
    await seedLead(ref.id);
    await storage.bucket().file('leads/u1/generated/1.png').save(Buffer.from('fakepng'), { contentType: 'image/png' });
    const result = await getResultByTokenDoc(ref.id, 't1');
    expect(result.roomRead).toBeNull();
    expect(result.challenges).toEqual([]);
  });

  it('returns status and resolved image URLs for a matching token', async () => {
    const ref = db.collection('leads').doc();
    await seedLead(ref.id);
    // The generated image path is resolved server-side via the Admin SDK
    // (bypassing storage.rules), so it must actually exist in Storage for
    // that resolution to succeed — same pattern as the runGeneration tests.
    await storage
      .bucket()
      .file('leads/u1/generated/1.png')
      .save(Buffer.from('fakepng'), { contentType: 'image/png' });

    const result = await getResultByTokenDoc(ref.id, 't1');

    expect(result.status).toBe('generated');
    expect(result.imageUrls).toHaveLength(1);
    expect(result.imageUrls[0]).toMatch(/^http/);
  });

  it('throws permission-denied for a wrong token', async () => {
    const ref = db.collection('leads').doc();
    await seedLead(ref.id);

    await expect(getResultByTokenDoc(ref.id, 'wrong-token')).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });

  it('throws permission-denied for a missing lead', async () => {
    await expect(getResultByTokenDoc('does-not-exist', 't1')).rejects.toMatchObject({
      code: 'permission-denied',
    });
  });

  it('returns labeled looks, pass and perk — even after the pass expired', async () => {
    const { leadId, leadToken } = await createLeadDoc('tok-owner');
    const p1 = 'leads/tok-owner/generated/a.png';
    const p2 = 'leads/tok-owner/generated/b.png';
    for (const p of [p1, p2]) await storage.bucket().file(p).save(Buffer.from('png'), { contentType: 'image/png' });
    await db.collection('leads').doc(leadId).update({
      status: 'rated',
      generatedImagePaths: [p1, p2],
      looks: [
        { imagePath: p1, styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: 1 },
        { imagePath: p2, styleSlug: 'japandi', colorMood: 'light_airy', createdAt: 2 },
      ],
      pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: Date.now() - 1, inFlight: 123 },
      perk: { code: 'ROOM-ABCD', discountPct: 10, validUntil: Date.now() + 1000 },
    });
    const res = await getResultByTokenDoc(leadId, leadToken);
    expect(res.looks.map((l) => l.styleSlug)).toEqual(['scandi', 'japandi']);
    expect(res.looks[1].url).toContain('alt=media');
    expect(res.pass).toEqual({ restylesTotal: 5, restylesUsed: 1, expiresAt: expect.any(Number) });
    expect(res.perk!.code).toBe('ROOM-ABCD');
  });

  it('returns empty looks and null pass/perk for a legacy lead', async () => {
    const { leadId, leadToken } = await createLeadDoc('tok-legacy');
    const res = await getResultByTokenDoc(leadId, leadToken);
    expect(res.looks).toEqual([]);
    expect(res.pass).toBeNull();
    expect(res.perk).toBeNull();
  });
});

describe('getResultByTokenDoc in French', () => {
  it('token result returns notesDisplay and editsDisplay', async () => {
    const ref = db.collection('leads').doc();
    const notes = [1, 2, 3].map((n) => ({ title: `T${n}`, detail: `D${n}` }));
    const notesDisplay = notes.map((n) => ({ title: `${n.title} fr`, detail: `${n.detail} fr` }));
    await seedLead(ref.id, {
      lang: 'fr',
      generatedImagePaths: ['leads/u1/generated/fr.png'],
      roomRead: { roomType: 'kitchen', fixed: [], notes, notesDisplay, lang: 'fr', createdAt: 5 },
      looks: [{ imagePath: 'leads/u1/generated/fr.png', styleSlug: 'japandi', colorMood: 'warm_cozy', createdAt: 1, edits: ['Add a lamp.'], editsDisplay: ['Ajouter une lampe.'] }],
    });
    await storage.bucket().file('leads/u1/generated/fr.png').save(Buffer.from('fakepng'), { contentType: 'image/png' });
    const result = await getResultByTokenDoc(ref.id, 't1');
    expect(result.roomRead?.notesDisplay).toEqual(notesDisplay);
    expect(result.looks[0]).toMatchObject({ edits: ['Add a lamp.'], editsDisplay: ['Ajouter une lampe.'] });
  });

  it('token result returns the changes with reasons and their language', async () => {
    const ref = db.collection('leads').doc();
    await seedLead(ref.id, {
      generatedImagePaths: ['leads/u1/generated/why.png'],
      looks: [{ imagePath: 'leads/u1/generated/why.png', styleSlug: 'japandi', colorMood: 'warm_cozy', createdAt: 1, changes: [{ text: 'A bigger rug', why: 'It anchors the room.' }], changesLang: 'en' }],
    });
    await storage.bucket().file('leads/u1/generated/why.png').save(Buffer.from('fakepng'), { contentType: 'image/png' });
    const result = await getResultByTokenDoc(ref.id, 't1');
    expect(result.looks[0]).toMatchObject({ changes: [{ text: 'A bigger rug', why: 'It anchors the room.' }], changesLang: 'en' });
  });
});
