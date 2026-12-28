import { describe, it, expect } from 'vitest';
import { buildContents } from './geminiProvider';

describe('buildContents', () => {
  const photo = Buffer.from('room');
  it('sends the customer photo, then the prompt', () => {
    expect(buildContents({ photoBytes: photo, mimeType: 'image/jpeg', prompt: 'p' })).toEqual([
      { inlineData: { data: photo.toString('base64'), mimeType: 'image/jpeg' } },
      { text: 'p' },
    ]);
  });
  it('puts style reference images after the customer photo and before the prompt', () => {
    const ref = Buffer.from('ref');
    const c = buildContents({ photoBytes: photo, mimeType: 'image/jpeg', prompt: 'p', referenceImages: [{ bytes: ref, mimeType: 'image/png' }] });
    expect(c).toHaveLength(3);
    expect(c[0]).toEqual({ inlineData: { data: photo.toString('base64'), mimeType: 'image/jpeg' } });
    expect(c[1]).toEqual({ inlineData: { data: ref.toString('base64'), mimeType: 'image/png' } });
    expect(c[2]).toEqual({ text: 'p' });
  });
});
