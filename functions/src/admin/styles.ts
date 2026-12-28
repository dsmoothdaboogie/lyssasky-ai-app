import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../admin';
import { assertAdmin } from '../guards';
import { validatePaint } from '../../../src/domain/paint';
import type { Style, StyleRecipe } from '../../../src/domain/types';

const SLUG_RE = /^[a-z0-9_-]+$/;
/** Optional French text: absent/blank is fine (English shows), anything but a string is rejected. */
function optFr(v: unknown, field: string): string | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'string') throw new HttpsError('invalid-argument', `Invalid ${field}`);
  return v.trim() ? v.trim() : undefined;
}
function str(v: unknown, field: string): string {
  if (typeof v !== 'string' || v.trim() === '') throw new HttpsError('invalid-argument', `Missing ${field}`);
  return v;
}
export function validateStyle(input: unknown): Style {
  if (typeof input !== 'object' || input === null) {
    throw new HttpsError('invalid-argument', 'Missing style');
  }
  const s = input as Record<string, unknown>;
  const slug = str(s.slug, 'slug');
  if (!SLUG_RE.test(slug)) throw new HttpsError('invalid-argument', 'slug must be lowercase letters, numbers, hyphens, or underscores');
  const r = (s.recipe ?? {}) as Record<string, unknown>;
  const recipe: StyleRecipe = {
    description: str(r.description, 'recipe.description'),
    materials: str(r.materials, 'recipe.materials'),
    palette: str(r.palette, 'recipe.palette'),
    furniture: str(r.furniture, 'recipe.furniture'),
    avoid: str(r.avoid, 'recipe.avoid'),
  };
  const galleryImages = Array.isArray(s.galleryImages) ? s.galleryImages.filter((x): x is string => typeof x === 'string') : [];
  let paint: Style['paint'];
  if (s.paint !== undefined) {
    try { paint = validatePaint(s.paint); } catch (e) { throw new HttpsError('invalid-argument', (e as Error).message); }
  }
  return {
    slug, name: str(s.name, 'name'), description: str(s.description, 'description'),
    galleryImages, recipe,
    ...(optFr(s.nameFr, 'nameFr') ? { nameFr: optFr(s.nameFr, 'nameFr') } : {}),
    ...(optFr(s.descriptionFr, 'descriptionFr') ? { descriptionFr: optFr(s.descriptionFr, 'descriptionFr') } : {}),
    sortOrder: typeof s.sortOrder === 'number' ? s.sortOrder : 0,
    active: s.active !== false,
    ...(paint ? { paint } : {}),
  };
}
/** Replaces the style doc, carrying over its paint when the admin form didn't send any. */
export async function adminSaveStyleDoc(style: Style): Promise<void> {
  const ref = db.collection('styles').doc(style.slug);
  const existing = style.paint ? undefined : ((await ref.get()).data() as Style | undefined)?.paint;
  await ref.set(existing ? { ...style, paint: existing } : style);
}
export async function adminDeleteStyleDoc(slug: string): Promise<void> {
  await db.collection('styles').doc(slug).delete();
}
export const adminSaveStyle = onCall(async (req) => {
  assertAdmin(req.auth);
  await adminSaveStyleDoc(validateStyle(req.data?.style));
  return { ok: true };
});
export const adminDeleteStyle = onCall(async (req) => {
  assertAdmin(req.auth);
  const slug = req.data?.slug;
  if (typeof slug !== 'string' || !slug) throw new HttpsError('invalid-argument', 'slug required');
  await adminDeleteStyleDoc(slug);
  return { ok: true };
});
