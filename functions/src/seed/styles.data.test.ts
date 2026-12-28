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

describe('Modern Traditional recipe', () => {
  const mt = STYLES.find((s) => s.slug === 'modern_traditional')!;
  it('asks for a modern linear or sculptural light and bans candle-style chandeliers', () => {
    expect(mt.recipe.furniture).toMatch(/linear or sculptural light fixture/);
    expect(mt.recipe.avoid).toMatch(/no chandeliers with candle arms or small shades/);
  });
  it('asks for large black-framed art and one jewel-tone accent', () => {
    expect(mt.recipe.furniture).toMatch(/one large .*art.* thin black frame/);
    expect(mt.recipe.furniture).toMatch(/one jewel-tone accent/);
  });
  it('names its three signature pieces in the description the planner reads first', () => {
    expect(mt.recipe.description).toMatch(/every room gets all three: a linear light fixture, one large thin black-framed artwork, and one jewel-tone accent/i);
  });
  it('never makes room for the art by removing cabinets or built-ins, and bans candle-style bulbs', () => {
    expect(mt.recipe.description).toMatch(/only on a wall that is already open; if there is none, skip the art. Never remove or change cabinets, windows or built-ins to make room/);
    expect(mt.recipe.avoid).toMatch(/no candle-style or exposed flame-tip bulbs/);
  });
  it('steers away from Mid-Century: no globe clusters, no tapered or peg legs', () => {
    expect(mt.recipe.avoid).toMatch(/no globe or Sputnik lights/);
    expect(mt.recipe.avoid).toMatch(/no tapered or peg-leg walnut furniture/);
  });
  it('keeps the high contrast that separates it from Transitional', () => {
    expect(mt.recipe.description).toMatch(/never soft and tonal like Transitional/);
  });
});
