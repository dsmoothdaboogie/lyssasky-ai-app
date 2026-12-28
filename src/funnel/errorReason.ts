import type { Messages } from '../i18n/en';

/** Why a customer-facing callable failed; the server sends it as the HttpsError details. */
export const ERROR_REASONS = [
  'style_unavailable', 'mood_unavailable', 'pass_ended', 'first_look_pending', 'look_in_progress',
  'restyles_used', 'generation_failed', 'room_reads_used', 'room_read_unavailable',
] as const;
export type ErrorReason = (typeof ERROR_REASONS)[number];

const isReason = (v: unknown): v is ErrorReason => (ERROR_REASONS as readonly unknown[]).includes(v);

/** The customer's message for a failed call, in their language; unknown failures get the generic line. */
export function errorText(err: unknown, t: Messages): string {
  const details = (err as { details?: unknown } | null)?.details;
  const reason = (details as { reason?: unknown } | null | undefined)?.reason;
  return isReason(reason) ? t.errors[reason] : t.errors.generic;
}
