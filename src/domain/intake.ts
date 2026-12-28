import type { RoomIntake } from './types';

/** "What's your biggest challenge with this room?" — fixed slugs so Marjorie can count them. */
export const CHALLENGES = [
  { value: 'cluttered', label: 'Feels cluttered' },
  { value: 'layout', label: "Layout doesn't work" },
  { value: 'dark', label: 'Too dark' },
  { value: 'unfinished', label: 'Feels unfinished' },
  { value: 'colours', label: 'Colours feel off' },
  { value: 'small', label: 'Small space' },
  { value: 'not_me', label: "Doesn't feel like me" },
  { value: 'kids_pets', label: 'Needs to be kid- or pet-proof' },
] as const satisfies readonly { value: string; label: string }[];
/** A challenge slug; customer screens label it from the dictionary (t.aboutRoom.challenges). */
export type ChallengeValue = (typeof CHALLENGES)[number]['value'];
export const isChallenge = (v: string): v is ChallengeValue => CHALLENGES.some((c) => c.value === v);
export const MAX_CHALLENGES = 2;
export const MAX_INTAKE_TEXT = 500;

export const challengeLabel = (slug: string) => CHALLENGES.find((c) => c.value === slug)?.label ?? slug;

function text(v: unknown, field: string): string | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'string') throw new Error(`${field} must be text`);
  const t = v.trim();
  if (t.length > MAX_INTAKE_TEXT) throw new Error(`${field} must be ${MAX_INTAKE_TEXT} characters or fewer`);
  return t || undefined;
}

/** Validates and normalises intake from the client. Throws an Error naming the problem. */
export function validateIntake(raw: unknown): RoomIntake {
  if (!raw || typeof raw !== 'object') throw new Error('intake must be an object');
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.challenges)) throw new Error('challenges must be a list');
  const challenges = [...new Set(r.challenges.map(String))];
  for (const c of challenges) {
    if (!CHALLENGES.some((x) => x.value === c)) throw new Error(`unknown challenge "${c}"`);
  }
  if (challenges.length > MAX_CHALLENGES) throw new Error(`pick at most ${MAX_CHALLENGES} challenges`);
  const out: RoomIntake = { challenges };
  const change = text(r.change, 'change');
  const keep = text(r.keep, 'keep');
  if (change) out.change = change;
  if (keep) out.keep = keep;
  return out;
}
