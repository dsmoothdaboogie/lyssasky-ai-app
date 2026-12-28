import { describe, it, expect, beforeEach } from 'vitest';
import { db, storage } from './admin';
import { createLeadDoc } from './leads';
import { restyleDoc } from './restyle';
import { DAY_MS, IN_FLIGHT_STALE_MS } from '../../src/domain/pass';
import type { GenerationProvider } from './generation/provider';
import type { Lead } from '../../src/domain/types';

const answers = { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' };

async function seedStyles() {
  for (const [slug, name, active] of [['scandi', 'Scandinavian', true], ['japandi', 'Japandi', true], ['retired', 'Retired', false]] as const) {
    await db.collection('styles').doc(slug).set({
      slug, name, description: '', galleryImages: [], sortOrder: 0, active,
      recipe: { description: 'd', materials: 'm', palette: 'p', furniture: 'f', avoid: 'a' },
    });
  }
}

async function seedPassLead(ownerUid: string, overrides: Partial<Lead> = {}) {
  const { leadId } = await createLeadDoc(ownerUid);
  const originalPhotoPath = `leads/${ownerUid}/${leadId}/original.jpg`;
  await storage.bucket().file(originalPhotoPath).save(Buffer.from('fakejpeg'), { contentType: 'image/jpeg' });
  const now = Date.now();
  await db.collection('leads').doc(leadId).update({
    status: 'generated', answers, originalPhotoPath,
    generatedImagePaths: ['leads/x/generated/first.png'],
    looks: [{ imagePath: 'leads/x/generated/first.png', styleSlug: 'scandi', colorMood: 'warm_cozy', createdAt: now }],
    pass: { restylesTotal: 5, restylesUsed: 0, expiresAt: now + 7 * DAY_MS },
    perk: { code: 'ROOM-TEST', discountPct: 10, validUntil: now + 30 * DAY_MS },
    ...overrides,
  });
  return leadId;
}

const read = async (id: string) => (await db.collection('leads').doc(id).get()).data() as Lead;
const failing: GenerationProvider = { async generate() { throw new Error('boom'); } };

beforeEach(seedStyles);

describe('restyleDoc', () => {
  it('stores the planned edits and walls choice on the new look', async () => {
    const id = await seedPassLead('r-plan');
    const plan = { roomType: 'living room', fixed: [], tips: [], edits: [
      { action: 'add' as const, target: 'by the sofa', change: 'a paper floor lamp' },
    ] };
    await restyleDoc(id, 'r-plan', { styleSlug: 'japandi', colorMood: 'light_airy' }, { planner: async () => plan });
    const look = (await read(id)).looks![1];
    expect(look.edits).toEqual(['Add a paper floor lamp by the sofa.']);
    expect(look.walls).toBe('style');
    expect(look.paint).toBeNull();
  });
  it('generates a new look with the chosen style/mood and consumes one restyle', async () => {
    const id = await seedPassLead('r1');
    const res = await restyleDoc(id, 'r1', { styleSlug: 'japandi', colorMood: 'light_airy' });
    const lead = await read(id);
    expect(res.restylesLeft).toBe(4);
    expect(lead.pass!.restylesUsed).toBe(1);
    expect(lead.pass!.inFlight).toBeUndefined();
    expect(lead.looks).toHaveLength(2);
    expect(lead.looks![1]).toMatchObject({ imagePath: res.imagePath, styleSlug: 'japandi', colorMood: 'light_airy' });
    expect(lead.generatedImagePaths).toHaveLength(2);
    expect(lead.status).toBe('generated');
    // answers are NOT rewritten — the restyle is an override, not a new questionnaire
    expect(lead.answers!.styleSlug).toBe('scandi');
    const gens = await db.collection('generations').where('leadId', '==', id).get();
    expect(gens.docs.map((d) => d.data().styleSlug)).toContain('japandi');
  });

  it('does not change status for rated or booked leads', async () => {
    for (const status of ['rated', 'booked'] as const) {
      const id = await seedPassLead(`r-${status}`, { status });
      await restyleDoc(id, `r-${status}`, { styleSlug: 'japandi', colorMood: 'warm_cozy' });
      expect((await read(id)).status).toBe(status);
    }
  });

  it('rejects a non-owner', async () => {
    const id = await seedPassLead('r2');
    await expect(restyleDoc(id, 'intruder', { styleSlug: 'japandi', colorMood: 'warm_cozy' })).rejects.toThrow(/permission/i);
  });

  it('lets a different uid restyle with the right lead token', async () => {
    const id = await seedPassLead('t1');
    const { leadToken } = await read(id);
    const res = await restyleDoc(id, 'other-device', { styleSlug: 'japandi', colorMood: 'light_airy' }, { leadToken });
    expect(res.restylesLeft).toBe(4);
    expect((await read(id)).pass!.restylesUsed).toBe(1);
  });

  it('rejects a wrong token, and no token, from a different uid', async () => {
    const id = await seedPassLead('t2');
    await expect(restyleDoc(id, 'other-device', { styleSlug: 'japandi', colorMood: 'warm_cozy' }, { leadToken: 'wrong' })).rejects.toThrow(/permission/i);
    await expect(restyleDoc(id, 'other-device', { styleSlug: 'japandi', colorMood: 'warm_cozy' })).rejects.toThrow(/permission/i);
    expect((await read(id)).pass!.restylesUsed).toBe(0);
  });

  it('still enforces pass limits for a token caller', async () => {
    const id = await seedPassLead('t3', { pass: { restylesTotal: 5, restylesUsed: 5, expiresAt: Date.now() + 7 * DAY_MS } });
    const { leadToken } = await read(id);
    await expect(restyleDoc(id, 'other-device', { styleSlug: 'japandi', colorMood: 'warm_cozy' }, { leadToken })).rejects.toThrow(/used all your restyles/);
  });

  it('rejects unknown or inactive styles and unknown moods', async () => {
    const id = await seedPassLead('r3');
    await expect(restyleDoc(id, 'r3', { styleSlug: 'nope', colorMood: 'warm_cozy' })).rejects.toThrow(/style isn't available/);
    await expect(restyleDoc(id, 'r3', { styleSlug: 'retired', colorMood: 'warm_cozy' })).rejects.toThrow(/style isn't available/);
    await expect(restyleDoc(id, 'r3', { styleSlug: 'japandi', colorMood: 'neon' })).rejects.toThrow(/color mood isn't available/);
    expect((await read(id)).pass!.restylesUsed).toBe(0);
  });

  it('rejects when exhausted', async () => {
    const id = await seedPassLead('r4', { pass: { restylesTotal: 5, restylesUsed: 5, expiresAt: Date.now() + DAY_MS } });
    await expect(restyleDoc(id, 'r4', { styleSlug: 'japandi', colorMood: 'warm_cozy' })).rejects.toThrow(/used all your restyles/);
  });

  it('rejects when expired, and for legacy leads with no pass', async () => {
    const expired = await seedPassLead('r5', { pass: { restylesTotal: 5, restylesUsed: 0, expiresAt: Date.now() - 1 } });
    await expect(restyleDoc(expired, 'r5', { styleSlug: 'japandi', colorMood: 'warm_cozy' })).rejects.toThrow(/Room Pass has ended/);
    const legacy = await seedPassLead('r6');
    await db.collection('leads').doc(legacy).update({ pass: null });
    await expect(restyleDoc(legacy, 'r6', { styleSlug: 'japandi', colorMood: 'warm_cozy' })).rejects.toThrow(/Room Pass has ended/);
  });

  it('rejects before the first preview exists', async () => {
    const id = await seedPassLead('r7', { status: 'paid', generatedImagePaths: [], looks: [] });
    await expect(restyleDoc(id, 'r7', { styleSlug: 'japandi', colorMood: 'warm_cozy' })).rejects.toThrow(/first look is still on its way/);
  });

  it('refunds the restyle and keeps status when generation fails', async () => {
    const id = await seedPassLead('r8');
    await expect(restyleDoc(id, 'r8', { styleSlug: 'japandi', colorMood: 'warm_cozy' }, { provider: failing }))
      .rejects.toThrow(/wasn't used/);
    const lead = await read(id);
    expect(lead.pass!.restylesUsed).toBe(0);
    expect(lead.pass!.inFlight).toBeUndefined();
    expect(lead.status).toBe('generated');
    expect(lead.looks).toHaveLength(1);
    const failed = await db.collection('generations').where('leadId', '==', id).where('status', '==', 'failed').get();
    expect(failed.size).toBe(1);
  });

  it('refunds the restyle when the provider hangs past the per-attempt timeout', async () => {
    const id = await seedPassLead('r8b');
    const hanging: GenerationProvider = { generate: () => new Promise(() => {}) };
    await expect(restyleDoc(id, 'r8b', { styleSlug: 'japandi', colorMood: 'warm_cozy' }, { provider: hanging, attemptTimeoutMs: 20 }))
      .rejects.toThrow(/wasn't used/);
    const lead = await read(id);
    expect(lead.pass!.restylesUsed).toBe(0);
    expect(lead.pass!.inFlight).toBeUndefined();
  });

  it('lets exactly one of two concurrent restyles run', async () => {
    const id = await seedPassLead('r9');
    const results = await Promise.allSettled([
      restyleDoc(id, 'r9', { styleSlug: 'japandi', colorMood: 'warm_cozy' }),
      restyleDoc(id, 'r9', { styleSlug: 'japandi', colorMood: 'light_airy' }),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(String(rejected.reason)).toMatch(/already being generated/);
    const lead = await read(id);
    expect(lead.pass!.restylesUsed).toBe(1);
    expect(lead.looks).toHaveLength(2);
  });

  it('ignores a stale inFlight marker from a crashed run', async () => {
    const now = Date.now();
    const id = await seedPassLead('r10', {
      pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: now + DAY_MS, inFlight: now - IN_FLIGHT_STALE_MS - 1 },
    });
    await restyleDoc(id, 'r10', { styleSlug: 'japandi', colorMood: 'warm_cozy' });
    expect((await read(id)).pass!.restylesUsed).toBe(2);
  });

  it('lets an admin restyle a lead they do not own', async () => {
    const id = await seedPassLead('r11');
    await restyleDoc(id, 'admin-uid', { styleSlug: 'japandi', colorMood: 'warm_cozy' }, { isAdmin: true });
    expect((await read(id)).looks).toHaveLength(2);
  });
});

describe('restyleDoc for a French lead', () => {
  it('a French restyle stores editsDisplay', async () => {
    const id = await seedPassLead('r-fr', { lang: 'fr' });
    const plan = { roomType: 'living room', fixed: [], tips: [], edits: [
      { action: 'add' as const, target: 'by the sofa', change: 'a paper floor lamp', display: 'Ajouter une lampe sur pied en papier près du canapé.' },
    ] };
    await restyleDoc(id, 'r-fr', { styleSlug: 'japandi', colorMood: 'light_airy' }, { planner: async () => plan });
    const look = (await read(id)).looks![1];
    expect(look.edits).toEqual(['Add a paper floor lamp by the sofa.']);
    expect(look.editsDisplay).toEqual(['Ajouter une lampe sur pied en papier près du canapé.']);
  });

  it('a restyle stores the changes with reasons', async () => {
    const id = await seedPassLead('r-why', { lang: 'fr' });
    const plan = { roomType: 'living room', fixed: [], tips: [], edits: [
      { action: 'add' as const, target: 'by the sofa', change: 'a paper floor lamp', display: 'Ajouter une lampe.', headline: 'Une lampe sur pied', why: 'Une lumière à hauteur des yeux réchauffe la soirée.' },
    ] };
    await restyleDoc(id, 'r-why', { styleSlug: 'japandi', colorMood: 'light_airy' }, { planner: async () => plan });
    const look = (await read(id)).looks![1];
    expect(look.changes).toEqual([{ text: 'Une lampe sur pied', why: 'Une lumière à hauteur des yeux réchauffe la soirée.' }]);
    expect(look.changesLang).toBe('fr');
  });
});

describe('restyleDoc error reasons', () => {
  it('restyle errors carry a reason', async () => {
    const ended = await seedPassLead('r-why1', { pass: { restylesTotal: 5, restylesUsed: 0, expiresAt: Date.now() - 1 } });
    await expect(restyleDoc(ended, 'r-why1', { styleSlug: 'japandi', colorMood: 'light_airy' }))
      .rejects.toMatchObject({ details: { reason: 'pass_ended' } });
    const used = await seedPassLead('r-why2', { pass: { restylesTotal: 5, restylesUsed: 5, expiresAt: Date.now() + DAY_MS } });
    await expect(restyleDoc(used, 'r-why2', { styleSlug: 'japandi', colorMood: 'light_airy' }))
      .rejects.toMatchObject({ details: { reason: 'restyles_used' } });
    const busy = await seedPassLead('r-why3', { pass: { restylesTotal: 5, restylesUsed: 1, expiresAt: Date.now() + DAY_MS, inFlight: Date.now() } });
    await expect(restyleDoc(busy, 'r-why3', { styleSlug: 'japandi', colorMood: 'light_airy' }))
      .rejects.toMatchObject({ details: { reason: 'look_in_progress' } });
    await expect(restyleDoc(busy, 'r-why3', { styleSlug: 'retired', colorMood: 'light_airy' }))
      .rejects.toMatchObject({ details: { reason: 'style_unavailable' } });
    await expect(restyleDoc(busy, 'r-why3', { styleSlug: 'japandi', colorMood: 'nope' }))
      .rejects.toMatchObject({ details: { reason: 'mood_unavailable' } });
    const failed = await seedPassLead('r-why4');
    await expect(restyleDoc(failed, 'r-why4', { styleSlug: 'japandi', colorMood: 'light_airy' }, { provider: failing, attemptTimeoutMs: 50 }))
      .rejects.toMatchObject({ details: { reason: 'generation_failed' }, message: "We couldn't create that look — your restyle wasn't used. Please try again." });
  });
});
