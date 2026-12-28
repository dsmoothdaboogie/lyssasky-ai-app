import { describe, it, expect } from 'vitest';
import { db, storage } from '../admin';
import { runGeneration, handleLeadPaid } from './runGeneration';
import { createMockGenerationProvider } from './mockProvider';
import type { EditPlan } from '../../../src/domain/editPlan';
import type { Lead, PaintColour } from '../../../src/domain/types';
import type { GenerationProvider } from './provider';
import sharp from 'sharp';

async function seedStyle() {
  await db.collection('styles').doc('scandi').set({
    slug: 'scandi', name: 'Scandinavian', description: 'Calm', galleryImages: [], sortOrder: 0, active: true,
    recipe: { description: 'd', materials: 'oak', palette: 'warm', furniture: 'low', avoid: 'clutter' },
  });
}

async function seedOriginalPhoto(path: string) {
  await storage.bucket().file(path).save(Buffer.from('fakejpeg'), { contentType: 'image/jpeg' });
}

describe('runGeneration', () => {
  it('produces an image and advances the lead to generated', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u1', leadToken: 't', status: 'paid',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u1/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u1/original.jpg');
    await runGeneration(ref.id, createMockGenerationProvider());
    const lead = (await ref.get()).data()!;
    expect(lead.status).toBe('generated');
    expect(lead.generatedImagePaths).toHaveLength(1);
    const gens = await db.collection('generations').where('leadId', '==', ref.id).get();
    expect(gens.size).toBe(1);
    expect(gens.docs[0].data().promptSnapshot).toMatch(/Scandinavian/);
    expect(gens.docs[0].data().recipeSnapshot).toEqual({
      description: 'd', materials: 'oak', palette: 'warm', furniture: 'low', avoid: 'clutter',
    });
  });

  it('retries once then marks the lead failed if the provider keeps throwing', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u2', leadToken: 't2', status: 'paid',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u2/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u2/original.jpg');
    let callCount = 0;
    const alwaysFailingProvider: GenerationProvider = {
      async generate() {
        callCount++;
        throw new Error('provider exploded');
      },
    };
    await runGeneration(ref.id, alwaysFailingProvider);
    expect(callCount).toBe(2);
    const lead = (await ref.get()).data()!;
    expect(lead.status).toBe('failed');
    expect(lead.timestamps.failed).toBeGreaterThan(0);
    expect(lead.generatedImagePaths).toHaveLength(0);
    const gens = await db.collection('generations').where('leadId', '==', ref.id).get();
    expect(gens.size).toBe(1);
    expect(gens.docs[0].data().status).toBe('failed');
    expect(gens.docs[0].data().error).toMatch(/provider exploded/);
  });

  it('marks the lead failed (without throwing) when the styleSlug has no matching style doc', async () => {
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u3', leadToken: 't3', status: 'paid',
      answers: { roomType: 'living_room', styleSlug: 'nonexistent-style', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u3/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u3/original.jpg');
    await expect(runGeneration(ref.id, createMockGenerationProvider())).resolves.toBeUndefined();
    const lead = (await ref.get()).data()!;
    expect(lead.status).toBe('failed');
    expect(lead.timestamps.failed).toBeGreaterThan(0);
    const gens = await db.collection('generations').where('leadId', '==', ref.id).get();
    expect(gens.size).toBe(1);
    expect(gens.docs[0].data().status).toBe('failed');
    expect(gens.docs[0].data().error).toMatch(/Unknown style/);
  });
});

describe('handleLeadPaid (onLeadPaid idempotency guard)', () => {
  it('does not append a second image when invoked twice for the same paid lead', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u4', leadToken: 't4', status: 'paid',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u4/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u4/original.jpg');

    // Simulates the real trigger's first delivery.
    await handleLeadPaid(ref.id);
    const afterFirst = (await ref.get()).data()!;
    expect(afterFirst.status).toBe('generated');
    expect(afterFirst.generatedImagePaths).toHaveLength(1);

    // Simulates an at-least-once redelivery of the same 'paid' event. The
    // live lead is no longer 'paid' (it's 'generated'), so the claim must
    // fail and generation must not run again.
    await handleLeadPaid(ref.id);
    const afterSecond = (await ref.get()).data()!;
    expect(afterSecond.generatedImagePaths).toHaveLength(1);
    expect(afterSecond.status).toBe('generated');
    const gens = await db.collection('generations').where('leadId', '==', ref.id).get();
    expect(gens.size).toBe(1);
  });

  it('does not double-generate when two claims race on a still-paid lead', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u5', leadToken: 't5', status: 'paid',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u5/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u5/original.jpg');

    // Two concurrent "redeliveries" of the same trigger event.
    await Promise.all([handleLeadPaid(ref.id), handleLeadPaid(ref.id)]);
    const gens = await db.collection('generations').where('leadId', '==', ref.id).get();
    expect(gens.size).toBe(1);
    const lead = (await ref.get()).data()!;
    expect(lead.generatedImagePaths).toHaveLength(1);
  });
});

describe('runGeneration result-ready email', () => {
  it('sends a result_ready email to the lead when an email is on file', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u6', leadToken: 'tok6', status: 'paid',
      email: 'customer@example.com',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u6/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u6/original.jpg');

    await runGeneration(ref.id, createMockGenerationProvider());

    const lead = (await ref.get()).data()!;
    expect(lead.status).toBe('generated');

    const snap = await db.collection('mail').where('leadId', '==', ref.id).get();
    expect(snap.size).toBe(1);
    const doc = snap.docs[0].data();
    expect(doc.to).toBe('customer@example.com');
    expect(doc.kind).toBe('result_ready');
    expect(doc.message.subject).toMatch(/room preview is ready/i);
    expect(doc.message.html).toContain(ref.id);
    expect(doc.message.html).toContain('tok6');
  });

  it('does not re-send the result_ready email on a regenerate — only the first success emails', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u8', leadToken: 'tok8', status: 'paid',
      email: 'customer@example.com',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u8/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u8/original.jpg');

    // First generation: success -> one result_ready email.
    await runGeneration(ref.id, createMockGenerationProvider());
    // Regenerate the same (now 'generated') lead: a second image, but no second email.
    await runGeneration(ref.id, createMockGenerationProvider());

    const lead = (await ref.get()).data()!;
    expect(lead.generatedImagePaths).toHaveLength(2);

    const snap = await db.collection('mail').where('leadId', '==', ref.id).get();
    const resultReady = snap.docs.filter((d) => d.data().kind === 'result_ready');
    expect(resultReady).toHaveLength(1);
  });

  it('does not send an email when the lead has no email on file', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u7', leadToken: 'tok7', status: 'paid',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u7/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u7/original.jpg');

    await runGeneration(ref.id, createMockGenerationProvider());

    const snap = await db.collection('mail').where('leadId', '==', ref.id).get();
    expect(snap.size).toBe(0);
  });
});

const bigImageProvider: GenerationProvider = {
  async generate() {
    const imageBytes = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#808080' } }).png().toBuffer();
    return { imageBytes, mimeType: 'image/png', costEstimate: 0.04 };
  },
};

async function seedPaidLead(ownerUid: string) {
  await seedStyle();
  const ref = db.collection('leads').doc();
  const originalPhotoPath = `leads/${ownerUid}/original.jpg`;
  await ref.set({
    id: ref.id, ownerUid, leadToken: `tok-${ownerUid}`, status: 'paid', looks: [],
    answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
    originalPhotoPath,
    generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
  });
  await seedOriginalPhoto(originalPhotoPath);
  return ref.id;
}

describe('runGeneration — Room Pass', () => {
  it('records the first preview as a labeled look', async () => {
    const leadId = await seedPaidLead('owner-look');
    await runGeneration(leadId);
    const lead = (await db.collection('leads').doc(leadId).get()).data()!;
    expect(lead.looks).toHaveLength(1);
    expect(lead.looks[0]).toMatchObject({
      imagePath: lead.generatedImagePaths[0],
      styleSlug: lead.answers.styleSlug,
      colorMood: lead.answers.colorMood,
    });
  });

  it('watermarks funnel output', async () => {
    const leadId = await seedPaidLead('owner-wm');
    await runGeneration(leadId, bigImageProvider);
    const lead = (await db.collection('leads').doc(leadId).get()).data()!;
    const [saved] = await storage.bucket().file(lead.generatedImagePaths[0]).download();
    const corner = await sharp(saved).extract({ left: 560, top: 540, width: 200, height: 40 }).raw().toBuffer();
    const plain = await sharp({ create: { width: 200, height: 40, channels: 3, background: '#808080' } }).raw().toBuffer();
    expect(corner.equals(plain)).toBe(false);
    const gen = await db.collection('generations').where('leadId', '==', leadId).get();
    expect(gen.docs[0].data().watermarkFailed).toBe(false);
  });
});

const shoji: PaintColour = { brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft warm white', role: 'main' };
const fivePlan: EditPlan = {
  roomType: 'living room', fixed: ['arched window'], tips: [],
  edits: [
    { action: 'replace', target: 'grey sofa', change: 'a low oak-frame sofa in oatmeal linen' },
    { action: 'replace', target: 'small rug', change: 'an 8×10 ft flat-woven wool rug' },
    { action: 'add', target: 'beside the sofa', change: 'a paper floor lamp' },
    { action: 'move', target: 'armchair', change: 'out of the walkway, angled toward the sofa' },
    { action: 'remove', target: 'stacked magazines', change: '' },
  ],
};

async function seedPaintedStyle(paint?: PaintColour[]) {
  await db.collection('styles').doc('japandi').set({
    slug: 'japandi', name: 'Japandi', description: 'Calm', galleryImages: [], sortOrder: 1, active: true,
    recipe: { description: 'd', materials: 'oak', palette: 'clay and charcoal', furniture: 'low', avoid: 'gloss' },
    ...(paint ? { paint } : {}),
  });
}

async function seedRulesLead(uid: string, extra: Partial<Lead> = {}) {
  const ref = db.collection('leads').doc();
  const path = `leads/${uid}/original.jpg`;
  await ref.set({
    id: ref.id, ownerUid: uid, leadToken: `t-${uid}`, status: 'paid',
    answers: { roomType: 'living_room', styleSlug: 'japandi', colorMood: 'neutral_calm', budget: '1k_5k', timeline: 'asap' },
    originalPhotoPath: path,
    generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    ...extra,
  });
  await seedOriginalPhoto(path);
  return ref;
}

const genFor = async (leadId: string) => (await db.collection('generations').where('leadId', '==', leadId).get()).docs[0].data();

describe('designer-rules generation', () => {
  it('uses the planned edits and stores them on the look', async () => {
    await seedPaintedStyle([shoji]);
    const ref = await seedRulesLead('p1', {
      intake: { challenges: ['dark'] },
      roomRead: { roomType: 'living room', fixed: [], notes: [{ title: 'Rug is floating', detail: 'Go 8x10.' }], createdAt: 1 },
    });
    let seen: any;
    const planner = async (input: any) => { seen = input; return fivePlan; };
    await runGeneration(ref.id, createMockGenerationProvider(), planner);
    const lead = (await ref.get()).data() as Lead;
    expect(lead.status).toBe('generated');
    const look = lead.looks![0];
    expect(look.edits).toHaveLength(6);
    expect(look.edits![5]).toMatch(/^Repaint the walls in Sherwin-Williams Shoji White SW 7042, a soft warm white\.$/);
    expect(look.paint?.name).toBe('Shoji White');
    expect(look.walls).toBe('style');
    const gen = await genFor(ref.id);
    expect(gen.planner).toBe('ok');
    expect(gen.edits).toEqual(look.edits);
    expect(gen.promptSnapshot).toContain('Make only these changes');
    expect(gen.promptSnapshot).toContain('arched window');
    expect(seen.context.intake).toEqual({ challenges: ['dark'] });
    expect(seen.context.roomRead.notes[0].title).toBe('Rug is floating');
    expect(seen.photo.mimeType).toBe('image/jpeg');
  });

  it('falls back to the recipe prompt when the planner throws', async () => {
    await seedPaintedStyle([shoji]);
    const ref = await seedRulesLead('p2');
    await runGeneration(ref.id, createMockGenerationProvider(), async () => { throw new Error('planner timed out'); });
    const lead = (await ref.get()).data() as Lead;
    expect(lead.status).toBe('generated');
    const gen = await genFor(ref.id);
    expect(gen.planner).toBe('fallback');
    expect(gen.promptSnapshot).toContain('clay and charcoal');
    expect(gen.promptSnapshot).toContain('Repaint the walls in Sherwin-Williams Shoji White SW 7042');
    expect(lead.looks![0].paint?.name).toBe('Shoji White');
  });

  it('keeps the walls and drops the paint when the customer keeps their colour', async () => {
    await seedPaintedStyle([shoji]);
    const ref = await seedRulesLead('p3');
    await ref.update({ 'answers.walls': 'keep' });
    await runGeneration(ref.id, createMockGenerationProvider(), async () => fivePlan);
    const lead = (await ref.get()).data() as Lead;
    expect(lead.looks![0].paint).toBeNull();
    expect(lead.looks![0].walls).toBe('keep');
    expect((await genFor(ref.id)).promptSnapshot).toMatch(/including: .*the existing wall colour/);
  });

  it('never passes sample (mock-mode) notes to the planner', async () => {
    await seedPaintedStyle([shoji]);
    const ref = await seedRulesLead('p5', {
      roomRead: { roomType: 'room', fixed: [], notes: [{ title: 'Sample', detail: 'x' }], createdAt: 1, mock: true },
    });
    let seen: any;
    await runGeneration(ref.id, createMockGenerationProvider(), async (input: any) => { seen = input; return fivePlan; });
    expect(seen.context.roomRead).toBeUndefined();
  });

  it('still generates, without a repaint, when the style paint data is broken', async () => {
    await db.collection('styles').doc('japandi').set({
      slug: 'japandi', name: 'Japandi', description: 'Calm', galleryImages: [], sortOrder: 1, active: true,
      recipe: { description: 'd', materials: 'oak', palette: 'clay', furniture: 'low', avoid: 'gloss' },
      paint: 'not-a-list',
    });
    const ref = await seedRulesLead('p6');
    await runGeneration(ref.id, createMockGenerationProvider());
    const lead = (await ref.get()).data() as Lead;
    expect(lead.status).toBe('generated');
    expect(lead.looks![0].paint).toBeNull();
  });

  it('generates for a legacy lead with no intake, room read or walls', async () => {
    await seedPaintedStyle();
    const ref = await seedRulesLead('p4');
    await runGeneration(ref.id, createMockGenerationProvider());
    const lead = (await ref.get()).data() as Lead;
    expect(lead.status).toBe('generated');
    expect(lead.looks![0].paint).toBeNull();
    expect(lead.looks![0].edits).toEqual([]);
    expect((await genFor(ref.id)).planner).toBe('skipped');
  });
});

describe('generation for a French lead', () => {
  const shojiFr: PaintColour = { ...shoji, descriptionFr: 'blanc chaud et doux' };
  const frPlan: EditPlan = { ...fivePlan, edits: fivePlan.edits.map((e) => ({ ...e, display: `FR: ${e.target}` })) };

  it("a French lead's first look stores editsDisplay with the French walls line", async () => {
    await seedPaintedStyle([shojiFr]);
    const ref = await seedRulesLead('fr1', { lang: 'fr' });
    let seenLang: unknown;
    await runGeneration(ref.id, createMockGenerationProvider(), async (input: any) => { seenLang = input.lang; return frPlan; });
    const look = ((await ref.get()).data() as Lead).looks![0];
    expect(seenLang).toBe('fr');
    expect(look.edits).toHaveLength(6);
    expect(look.editsDisplay).toHaveLength(6);
    expect(look.editsDisplay![0]).toMatch(/^FR: /);
    expect(look.editsDisplay![5]).toBe('Repeindre les murs en Sherwin-Williams Shoji White SW 7042, blanc chaud et doux.');
  });

  it('the image prompt for a French lead is still English', async () => {
    await seedPaintedStyle([shojiFr]);
    const ref = await seedRulesLead('fr2', { lang: 'fr', answers: {
      roomType: 'living_room', styleSlug: 'japandi', colorMood: 'neutral_calm', budget: '1k_5k', timeline: 'asap', walls: 'custom', wallColour: 'vert sauge',
    } });
    const prompts: string[] = [];
    const base = createMockGenerationProvider();
    const provider = { generate: (input: { prompt: string } & Record<string, any>) => { prompts.push(input.prompt); return base.generate(input as any); } };
    await runGeneration(ref.id, provider, async () => frPlan);
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain('Repaint the walls');
    expect(prompts[0]).not.toMatch(/«|Repeindre|FR: /);
    const look = ((await ref.get()).data() as Lead).looks![0];
    expect(look.editsDisplay![look.editsDisplay!.length - 1]).toBe('Repeindre les murs dans la couleur que vous avez choisie\u00a0: «\u00a0vert sauge\u00a0».');
  });

  it('falls back to the French walls line alone when the planner fails', async () => {
    await seedPaintedStyle([shojiFr]);
    const ref = await seedRulesLead('fr3', { lang: 'fr' });
    await runGeneration(ref.id, createMockGenerationProvider(), async () => { throw new Error('planner timed out'); });
    const look = ((await ref.get()).data() as Lead).looks![0];
    expect(look.editsDisplay).toEqual(['Repeindre les murs en Sherwin-Williams Shoji White SW 7042, blanc chaud et doux.']);
  });

  it('a French look stores the changes with reasons in French', async () => {
    await seedPaintedStyle([shojiFr]);
    const ref = await seedRulesLead('fr4', { lang: 'fr' });
    const why: EditPlan = { ...frPlan, edits: frPlan.edits.map((e, i) => ({ ...e, headline: `Titre ${i}`, why: `Parce que ${i}` })) };
    await runGeneration(ref.id, createMockGenerationProvider(), async () => why);
    const look = ((await ref.get()).data() as Lead).looks![0];
    expect(look.changesLang).toBe('fr');
    expect(look.changes![0]).toEqual({ text: 'Titre 0', why: 'Parce que 0' });
    expect(look.changes!.length).toBeLessThanOrEqual(4);
  });

  it('an English lead stores no editsDisplay', async () => {
    await seedPaintedStyle([shoji]);
    const ref = await seedRulesLead('en1');
    await runGeneration(ref.id, createMockGenerationProvider(), async () => fivePlan);
    expect(((await ref.get()).data() as Lead).looks![0]).not.toHaveProperty('editsDisplay');
  });

  it('an English look stores the changes with reasons; a plan without reasons stores none', async () => {
    await seedPaintedStyle([shoji]);
    const ref = await seedRulesLead('en2');
    const why: EditPlan = { ...fivePlan, edits: fivePlan.edits.map((e, i) => ({ ...e, headline: `Change ${i}`, why: `Because ${i}` })) };
    await runGeneration(ref.id, createMockGenerationProvider(), async () => why);
    const look = ((await ref.get()).data() as Lead).looks![0];
    expect(look.changesLang).toBe('en');
    expect(look.changes![0]).toEqual({ text: 'Change 0', why: 'Because 0' });
    const ref2 = await seedRulesLead('en3');
    await runGeneration(ref2.id, createMockGenerationProvider(), async () => fivePlan);
    expect(((await ref2.get()).data() as Lead).looks![0]).not.toHaveProperty('changes');
  });
});

describe('result-ready email for a French lead', () => {
  it('is in French and links with lang=fr', async () => {
    await seedStyle();
    const ref = db.collection('leads').doc();
    await ref.set({
      id: ref.id, ownerUid: 'u-fr-mail', leadToken: 'tokfr', status: 'paid', lang: 'fr',
      email: 'client@example.com',
      answers: { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' },
      originalPhotoPath: 'leads/u-fr-mail/original.jpg',
      generatedImagePaths: [], costEstimateTotal: 0, timestamps: {}, createdAt: 0, updatedAt: 0,
    });
    await seedOriginalPhoto('leads/u-fr-mail/original.jpg');
    await runGeneration(ref.id, createMockGenerationProvider());
    const doc = (await db.collection('mail').where('leadId', '==', ref.id).get()).docs[0].data();
    expect(doc.message.subject).toMatch(/aperçu/);
    expect(doc.message.html).toContain('Votre aperçu est prêt');
    expect(doc.message.html).toContain('&amp;lang=fr');
  });
});
