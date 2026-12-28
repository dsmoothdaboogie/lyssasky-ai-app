import { parseLang, localized, LOCALE } from './lang';

describe('lang', () => {
  it('parses only an exact "fr" as French', () => {
    expect(parseLang('fr')).toBe('fr');
    expect(parseLang('FR')).toBe('en');
    expect(parseLang('fr-CA')).toBe('en');
    expect(parseLang(undefined)).toBe('en');
    expect(LOCALE).toEqual({ en: 'en-CA', fr: 'fr-CA' });
  });
  it('localized picks French only when present and non-blank', () => {
    expect(localized('Sofa', 'Canapé', 'fr')).toBe('Canapé');
    expect(localized('Sofa', '  ', 'fr')).toBe('Sofa');
    expect(localized('Sofa', undefined, 'fr')).toBe('Sofa');
    expect(localized('Sofa', 'Canapé', 'en')).toBe('Sofa');
  });
});
