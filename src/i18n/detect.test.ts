import { detectLang } from './detect';

const base = { search: '', stored: null, previewStored: null, navigatorLanguages: ['en-US'], frenchEnabled: true };

describe('detectLang', () => {
  it('?lang=fr wins over a saved en and an English browser', () => {
    expect(detectLang({ ...base, search: '?lang=fr', stored: 'en' })).toEqual({ lang: 'fr', preview: false });
  });
  it('?lang=en wins over a French browser', () => {
    expect(detectLang({ ...base, search: '?lead=x&lang=en', navigatorLanguages: ['fr-CA'] }).lang).toBe('en');
  });
  it('saved choice wins over the browser', () => {
    expect(detectLang({ ...base, stored: 'fr' }).lang).toBe('fr');
    expect(detectLang({ ...base, stored: 'en', navigatorLanguages: ['fr-CA'] }).lang).toBe('en');
  });
  it('fr-CA browser gives fr', () => {
    expect(detectLang({ ...base, navigatorLanguages: ['fr-CA', 'en'] }).lang).toBe('fr');
  });
  it('en-US then fr gives en (first entry only)', () => {
    expect(detectLang({ ...base, navigatorLanguages: ['en-US', 'fr'] }).lang).toBe('en');
  });
  it('flag off: French browser, ?lang=fr and saved fr all give en', () => {
    expect(detectLang({ ...base, frenchEnabled: false, search: '?lang=fr', stored: 'fr', navigatorLanguages: ['fr-CA'] }))
      .toEqual({ lang: 'en', preview: false });
  });
  it('?preview=fr gives fr with the flag off and reports preview', () => {
    expect(detectLang({ ...base, frenchEnabled: false, search: '?preview=fr' })).toEqual({ lang: 'fr', preview: true });
  });
  it('previewStored fr gives fr with the flag off', () => {
    expect(detectLang({ ...base, frenchEnabled: false, previewStored: 'fr' })).toEqual({ lang: 'fr', preview: true });
  });
  it('in preview, the toggle choice still applies', () => {
    expect(detectLang({ ...base, frenchEnabled: false, previewStored: 'fr', stored: 'en' })).toEqual({ lang: 'en', preview: true });
  });
});
