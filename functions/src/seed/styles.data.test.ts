import { describe, it, expect } from 'vitest';
import { STYLES } from './styles.data';
import { PAINT_BRANDS } from '../../../src/domain/paint';

describe('seeded style paint', () => {
  it('every style has main, alt and accent paint from the allowed brands', () => {
    expect(STYLES).toHaveLength(10);
    for (const s of STYLES) {
      expect(s.paint?.map((p) => p.role), s.slug).toEqual(['main', 'alt', 'accent']);
      for (const p of s.paint!) {
        expect(PAINT_BRANDS, `${s.slug} ${p.name}`).toContain(p.brand);
        expect(p.name.trim()).not.toBe('');
        expect(p.hex).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(typeof p.code).toBe('string');
      }
    }
  });
  it('gives Japandi Portola Figueroa as its main colour, with no code', () => {
    const main = STYLES.find((s) => s.slug === 'japandi')!.paint![0];
    expect(main).toMatchObject({ brand: 'Portola Paints', code: '', role: 'main' });
    expect(main.name).toMatch(/Figueroa/);
  });

  it('every seed style has a French name and description', () => {
    for (const s of STYLES) {
      expect(s.nameFr?.trim(), s.slug).toBeTruthy();
      expect(s.descriptionFr?.trim(), s.slug).toBeTruthy();
      expect(s.descriptionFr, s.slug).not.toBe(s.description);
    }
  });
  it('every paint swatch has a French description', () => {
    for (const s of STYLES) for (const p of s.paint ?? []) expect(p.descriptionFr?.trim(), `${s.slug} ${p.role}`).toBeTruthy();
  });
});
