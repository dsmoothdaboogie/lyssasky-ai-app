import { describe, it, expect } from 'vitest';
import { db } from './admin';
import { createLeadDoc } from './leads';
import { updateLeadAnswersDoc } from './leads';

const answers = { roomType: 'living_room', styleSlug: 'scandi', colorMood: 'warm_cozy', budget: '1k_5k', timeline: 'asap' };

describe('updateLeadAnswersDoc', () => {
  it('records when and which version of the terms the customer agreed to', async () => {
    const { leadId } = await createLeadDoc('t1');
    const before = Date.now();
    await updateLeadAnswersDoc(leadId, 't1', answers, 'a@b.com', '2026-12-28');
    const lead = (await db.collection('leads').doc(leadId).get()).data()!;
    expect(lead.termsVersion).toBe('2026-12-28');
    expect(lead.termsAcceptedAt).toBeGreaterThanOrEqual(before);
  });

  it('saves a valid walls choice', async () => {
    const { leadId } = await createLeadDoc('w1');
    await updateLeadAnswersDoc(leadId, 'w1', { ...answers, walls: 'custom', wallColour: 'soft sage', keep: 'my piano' } as never, 'a@b.com');
    const lead = (await db.collection('leads').doc(leadId).get()).data()!;
    expect(lead.answers).toMatchObject({ walls: 'custom', wallColour: 'soft sage', keep: 'my piano' });
  });
  it('rejects an unknown walls value, an over-long or non-string colour, and an over-long keep', async () => {
    const { leadId } = await createLeadDoc('w2');
    for (const bad of [
      { walls: 'repaint-everything' },
      { walls: 'custom', wallColour: 'x'.repeat(81) },
      { walls: 'custom', wallColour: 42 },
      { keep: 'x'.repeat(501) },
    ]) {
      await expect(updateLeadAnswersDoc(leadId, 'w2', { ...answers, ...bad } as never, 'a@b.com'))
        .rejects.toMatchObject({ code: 'invalid-argument' });
    }
    expect((await db.collection('leads').doc(leadId).get()).data()!.answers).toBeUndefined();
  });

  it('saves answers + email for the owner', async () => {
    const { leadId } = await createLeadDoc('owner1');
    await updateLeadAnswersDoc(leadId, 'owner1', answers, 'a@b.com');
    const lead = (await db.collection('leads').doc(leadId).get()).data()!;
    expect(lead.email).toBe('a@b.com');
    expect(lead.answers.styleSlug).toBe('scandi');

    const events = await db.collection('events').where('leadId', '==', leadId).get();
    const types = events.docs.map(d => d.data().type).sort();
    expect(types).toContain('email_captured');
    expect(types).toContain('questionnaire_completed');
    const q = events.docs.find(d => d.data().type === 'questionnaire_completed')!;
    expect(q.data().meta.style).toBe(answers.styleSlug);
  });
  it('rejects a non-owner', async () => {
    const { leadId } = await createLeadDoc('owner1');
    await expect(updateLeadAnswersDoc(leadId, 'intruder', answers, 'x@y.com'))
      .rejects.toThrow(/permission/i);
  });
  it('rejects updating a non-existent lead', async () => {
    await expect(updateLeadAnswersDoc('does-not-exist', 'u', answers, 'e@x.com'))
      .rejects.toThrow(/not.?found/i);
  });
});
