import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { imageStats, meanAbsDiff, basicChecks } from './checks';

const solid = (w: number, h: number, v: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: { r: v, g: v, b: v } } }).jpeg().toBuffer();

/** Left half black, right half white: high variation, like a real photo. */
const split = (w: number, h: number, flip = false) => {
  const raw = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const white = (x >= w / 2) !== flip;
    raw.fill(white ? 255 : 0, (y * w + x) * 3, (y * w + x) * 3 + 3);
  }
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
};

describe('imageStats', () => {
  it('reports size and how much the image varies', async () => {
    const flat = await imageStats(await solid(90, 160, 128));
    expect(flat).toMatchObject({ width: 90, height: 160 });
    expect(flat.stdev).toBeLessThan(2);
    expect((await imageStats(await split(90, 160))).stdev).toBeGreaterThan(100);
  });

  it('throws on bytes that are not an image', async () => {
    await expect(imageStats(Buffer.from('not an image'))).rejects.toThrow();
  });
});

describe('meanAbsDiff', () => {
  it('is ~0 for the same picture at a different size and large for different pictures', async () => {
    expect(await meanAbsDiff(await split(90, 160), await split(180, 320))).toBeLessThan(3);
    expect(await meanAbsDiff(await split(90, 160), await split(90, 160, true))).toBeGreaterThan(200);
  });
});

describe('basicChecks', () => {
  const input = { width: 900, height: 1600, stdev: 50 };
  const good = { width: 768, height: 1376, stdev: 48 };
  const names = (r: ReturnType<typeof basicChecks>) => r.filter((c) => !c.ok).map((c) => c.name);

  it('passes a varied image with the same framing that differs from the input', () => {
    expect(names(basicChecks(input, good, 40))).toEqual([]);
  });

  it('fails a result whose shape changed (e.g. portrait in, square out)', () => {
    expect(names(basicChecks(input, { width: 1024, height: 1024, stdev: 48 }, 40))).toEqual(['framing']);
  });

  it('fails a blank result', () => {
    expect(names(basicChecks(input, { ...good, stdev: 3 }, 40))).toEqual(['not-blank']);
  });

  it('fails a result that is just the input handed back', () => {
    expect(names(basicChecks(input, good, 2))).toEqual(['changed']);
  });
});
