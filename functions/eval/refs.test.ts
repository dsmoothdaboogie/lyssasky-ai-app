import { describe, it, expect } from 'vitest';
import { pickReferencePhotos, referenceNote } from './refs';

const photos = [
  { style: 'transitional', storagePath: 'styles/transitional/transitional-1.jpg', room: 'living room' },
  { style: 'transitional', storagePath: 'styles/transitional/transitional-2.jpg', room: 'bedroom' },
  { style: 'transitional', storagePath: 'styles/transitional/transitional-3.jpg', room: 'kitchen' },
  { style: 'japandi', storagePath: 'styles/japandi/japandi-1.jpg', room: 'bedroom' },
];

describe('pickReferencePhotos', () => {
  it('picks the same room type first, then others from the same style, at most 2', () => {
    expect(pickReferencePhotos(photos, 'transitional', 'bedroom')).toEqual([
      'styles/transitional/transitional-2.jpg', 'styles/transitional/transitional-1.jpg',
    ]);
    expect(pickReferencePhotos(photos, 'transitional', 'living-room')[0]).toBe('styles/transitional/transitional-1.jpg');
  });
  it('never picks another style', () => {
    expect(pickReferencePhotos(photos, 'japandi', 'kitchen')).toEqual(['styles/japandi/japandi-1.jpg']);
  });
});

describe('referenceNote', () => {
  it('says to edit only the first image and borrow style, never architecture', () => {
    const n = referenceNote(2);
    expect(n).toMatch(/first image/);
    expect(n).toMatch(/2 reference/);
    expect(n).toMatch(/never copy their architecture, layout, windows or camera angle/);
  });
});
