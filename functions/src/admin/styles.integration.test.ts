import { describe, it, expect } from 'vitest';
import { db } from '../admin';
import { adminSaveStyleDoc, adminDeleteStyleDoc, validateStyle } from './styles';

const style = {
  slug: 'teststyle', name: 'Test Style', description: 'd', galleryImages: ['data:image/svg+xml,x'],
  recipe: { description: 'd', materials: 'm', palette: 'p', furniture: 'f', avoid: 'a' },
  sortOrder: 9, active: true,
};

describe('admin styles', () => {
  it('upserts a valid style', async () => {
    await adminSaveStyleDoc(validateStyle(style));
    const snap = await db.collection('styles').doc('teststyle').get();
    expect(snap.data()!.name).toBe('Test Style');
  });
  it('updates an existing style by slug', async () => {
    await adminSaveStyleDoc(validateStyle({ ...style, name: 'Renamed' }));
    const snap = await db.collection('styles').doc('teststyle').get();
    expect(snap.data()!.name).toBe('Renamed');
  });
  it('deletes a style', async () => {
    await adminDeleteStyleDoc('teststyle');
    const snap = await db.collection('styles').doc('teststyle').get();
    expect(snap.exists).toBe(false);
  });
  it('rejects a style missing a slug', () => {
    expect(() => validateStyle({ ...style, slug: '' })).toThrow(/slug/i);
  });
  it('rejects a style missing recipe fields', () => {
    expect(() => validateStyle({ ...style, recipe: { description: 'd' } })).toThrow(/recipe/i);
  });
  it('rejects undefined input with an HttpsError, not a raw TypeError', () => {
    expect(() => validateStyle(undefined)).toThrow(/style/i);
    try {
      validateStyle(undefined);
      throw new Error('expected validateStyle to throw');
    } catch (e) {
      expect(e).not.toBeInstanceOf(TypeError);
    }
  });
  it('rejects a style missing a name', () => {
    expect(() => validateStyle({ ...style, name: '' })).toThrow(/name/i);
  });
  it('accepts a slug containing hyphens', () => {
    expect(validateStyle({ ...style, slug: 'mid-century' }).slug).toBe('mid-century');
  });
  it('rejects a slug with spaces or uppercase', () => {
    expect(() => validateStyle({ ...style, slug: 'Mid Century' })).toThrow(/slug/i);
  });
  it('keeps existing paint when the admin saves without it', async () => {
    const paint = [{ brand: 'Sherwin-Williams', name: 'Shoji White', code: 'SW 7042', hex: '#E6DFCF', description: 'soft warm white', role: 'main' }];
    await db.collection('styles').doc('painted').set({ ...style, slug: 'painted', paint });
    await adminSaveStyleDoc(validateStyle({ ...style, slug: 'painted', name: 'Painted' }));
    const saved = (await db.collection('styles').doc('painted').get()).data()!;
    expect(saved.name).toBe('Painted');
    expect(saved.paint).toEqual(paint);
  });
  it('rejects paint from an unknown brand', () => {
    expect(() => validateStyle({ ...style, paint: [{ brand: 'Behr', name: 'X', code: '', hex: '#FFFFFF', description: '', role: 'main' }] }))
      .toThrow(/brand/);
  });

  it('saves French name and description', async () => {
    await adminSaveStyleDoc(validateStyle({ ...style, slug: 'fr-style', nameFr: 'Scandinave', descriptionFr: 'Clair et aéré.' }));
    const doc = (await db.collection('styles').doc('fr-style').get()).data()!;
    expect(doc.nameFr).toBe('Scandinave');
    expect(doc.descriptionFr).toBe('Clair et aéré.');
  });
  it('rejects a non-string nameFr', () => {
    expect(() => validateStyle({ ...style, nameFr: 42 })).toThrow(/nameFr/);
  });
  it('keeps a paint swatch French description', () => {
    const s = validateStyle({ ...style, paint: [{ brand: 'Benjamin Moore', name: 'Classic Gray', code: 'OC-23', hex: '#E3E0D7', description: 'warm grey', descriptionFr: 'gris chaud', role: 'main' }] });
    expect(s.paint![0].descriptionFr).toBe('gris chaud');
  });
});
