import sharp from 'sharp';

/**
 * Cheap, deterministic checks on a generated image, run before any AI judge:
 * did a real picture come back, with the same framing, that isn't blank and
 * isn't just the customer's photo handed back unchanged?
 */

export interface ImageStats { width: number; height: number; stdev: number }
export interface CheckResult { name: 'framing' | 'not-blank' | 'changed'; ok: boolean; detail: string }

/** Largest allowed relative difference in width/height ratio. */
export const MAX_RATIO_DRIFT = 0.05;
/** Below this greyscale standard deviation (0–255) an image is effectively blank. */
export const MIN_STDEV = 8;
/** Below this mean per-pixel difference (0–255) the output is the input handed back. */
export const MIN_DIFF = 6;

export async function imageStats(bytes: Buffer): Promise<ImageStats> {
  const img = sharp(bytes).rotate(); // respect EXIF orientation, as browsers do
  const { width, height } = await img.clone().toBuffer({ resolveWithObject: true }).then((r) => r.info);
  const { channels } = await img.greyscale().stats();
  return { width, height, stdev: channels[0].stdev };
}

/** Mean absolute greyscale difference after shrinking both to the same small grid. */
export async function meanAbsDiff(a: Buffer, b: Buffer): Promise<number> {
  const grid = (bytes: Buffer) =>
    sharp(bytes).rotate().greyscale().resize(64, 64, { fit: 'fill' }).raw().toBuffer();
  const [pa, pb] = await Promise.all([grid(a), grid(b)]);
  let sum = 0;
  for (let i = 0; i < pa.length; i++) sum += Math.abs(pa[i] - pb[i]);
  return sum / pa.length;
}

export function basicChecks(input: ImageStats, output: ImageStats, diff: number): CheckResult[] {
  const rIn = input.width / input.height;
  const rOut = output.width / output.height;
  const drift = Math.abs(rOut - rIn) / rIn;
  return [
    {
      name: 'framing',
      ok: drift <= MAX_RATIO_DRIFT,
      detail: `shape ${output.width}×${output.height} vs input ${input.width}×${input.height} (${(drift * 100).toFixed(1)}% off)`,
    },
    { name: 'not-blank', ok: output.stdev >= MIN_STDEV, detail: `variation ${output.stdev.toFixed(1)}` },
    { name: 'changed', ok: diff >= MIN_DIFF, detail: `difference from input ${diff.toFixed(1)}` },
  ];
}
