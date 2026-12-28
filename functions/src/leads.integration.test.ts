import { describe, it, expect } from 'vitest';
import { db } from './admin';
import { createLeadDoc, setLeadLangDoc } from './leads';

describe('createLeadDoc', () => {
  it('creates a captured lead owned by the uid', async () => {
    const { leadId, leadToken } = await createLeadDoc('uid_abc');
    const snap = await db.collection('leads').doc(leadId).get();
    const lead = snap.data()!;
    expect(lead.status).toBe('captured');
    expect(lead.ownerUid).toBe('uid_abc');
    expect(lead.leadToken).toBe(leadToken);
    expect(lead.generatedImagePaths).toEqual([]);
  });
});

describe('lead language', () => {
  it('createLead stores the language, defaulting to en', async () => {
    const { leadId: a } = await createLeadDoc('lang1');
    const { leadId: b } = await createLeadDoc('lang2', 'fr');
    expect((await db.collection('leads').doc(a).get()).data()!.lang).toBe('en');
    expect((await db.collection('leads').doc(b).get()).data()!.lang).toBe('fr');
  });
  it('setLeadLang lets the owner switch to fr', async () => {
    const { leadId } = await createLeadDoc('lang3');
    await setLeadLangDoc(leadId, 'lang3', 'fr');
    expect((await db.collection('leads').doc(leadId).get()).data()!.lang).toBe('fr');
  });
  it('setLeadLang accepts the result token from another device', async () => {
    const { leadId, leadToken } = await createLeadDoc('lang4');
    await setLeadLangDoc(leadId, 'someone-else', 'fr', leadToken);
    expect((await db.collection('leads').doc(leadId).get()).data()!.lang).toBe('fr');
  });
  it('setLeadLang rejects a stranger without the token', async () => {
    const { leadId } = await createLeadDoc('lang5');
    await expect(setLeadLangDoc(leadId, 'stranger', 'fr')).rejects.toMatchObject({ code: 'permission-denied' });
  });
  it('setLeadLang stores en for an unknown value', async () => {
    const { leadId } = await createLeadDoc('lang6', 'fr');
    await setLeadLangDoc(leadId, 'lang6', 'de');
    expect((await db.collection('leads').doc(leadId).get()).data()!.lang).toBe('en');
  });
});
