import { describe, expect, test, vi, beforeEach } from 'vitest';

const call = vi.fn().mockResolvedValue({ data: { ok: true, leadId: 'l1', leadToken: 't' } });
vi.mock('./client', () => ({ db: {}, functions: {}, storage: {} }));
vi.mock('firebase/functions', () => ({ httpsCallable: vi.fn((_f: unknown, name: string) => (data: unknown) => call(name, data)) }));

import { apiCreateLead, apiSetLeadLang } from './api';

describe('language callables', () => {
  beforeEach(() => call.mockClear());
  test('apiCreateLead sends the language', async () => {
    await apiCreateLead('fr');
    expect(call).toHaveBeenCalledWith('createLead', { lang: 'fr' });
  });
  test('apiCreateLead defaults to English', async () => {
    await apiCreateLead();
    expect(call).toHaveBeenCalledWith('createLead', { lang: 'en' });
  });
  test('apiSetLeadLang sends lead, language and token', async () => {
    await apiSetLeadLang('l1', 'fr', 'tok');
    expect(call).toHaveBeenCalledWith('setLeadLang', { leadId: 'l1', lang: 'fr', leadToken: 'tok' });
  });
  test('apiSetLeadLang omits a missing token', async () => {
    await apiSetLeadLang('l1', 'en');
    expect(call).toHaveBeenCalledWith('setLeadLang', { leadId: 'l1', lang: 'en' });
  });
});
