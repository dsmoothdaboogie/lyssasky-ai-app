import type { CheckResult } from './checks';

/** The AI judge's 1–5 scores for one restyle, plus a one-line reason. */
export interface JudgeScores {
  /** Reads clearly as the requested style. */
  style: number;
  /** Same room: windows, walls, architecture and camera angle kept. */
  sameRoom: number;
  /** Looks like a real photograph, no AI artifacts. */
  photoreal: number;
  /** None of the style recipe's "avoid" items appear. */
  avoid: number;
  /** Placement and scale follow basic interior design standards (designRules.ts). */
  design: number;
  reason: string;
}

export const SCORE_KEYS = ['style', 'sameRoom', 'photoreal', 'avoid', 'design'] as const;
export const PASS_SCORE = 4;
/** Share of results the judge must name correctly from the after photo alone. */
export const BLIND_MIN_ACCURACY = 0.75;

export interface CaseResult {
  room: string;
  styleSlug: string;
  styleName: string;
  /** Path of the generated image, relative to the report. */
  outputFile?: string;
  checks: CheckResult[];
  judge?: JudgeScores;
  /** Style slug the judge named seeing only the after photo. */
  blindGuess?: string;
  /** Plan-then-edit variant: the edits the image model was told to make. */
  edits?: string[];
  /** Plan-rules variant: plain tips about the original room, as Marjorie might give them. */
  tips?: string[];
  /** Live variant: "What we changed, and why" as the customer would see it. */
  changes?: { text: string; why: string }[];
  /** Live variant with --scenario: what the customer told us and the room notes they saw. */
  scenario?: unknown;
  roomNotes?: { title: string; detail: string }[];
  error?: string;
  durationMs: number;
}

export interface Summary {
  total: number;
  passed: number;
  failed: number;
  blindCorrect: number;
  blindTotal: number;
  blindAccuracy: number;
}

export const judgePasses = (s: JudgeScores) => SCORE_KEYS.every((k) => s[k] >= PASS_SCORE);

export const casePasses = (r: CaseResult) =>
  !r.error && r.checks.every((c) => c.ok) && !!r.judge && judgePasses(r.judge);

export function summarize(results: CaseResult[]): Summary {
  const passed = results.filter(casePasses).length;
  const guessed = results.filter((r) => r.blindGuess !== undefined);
  const blindCorrect = guessed.filter((r) => r.blindGuess === r.styleSlug).length;
  return {
    total: results.length,
    passed,
    failed: results.length - passed,
    blindCorrect,
    blindTotal: guessed.length,
    blindAccuracy: guessed.length ? blindCorrect / guessed.length : 0,
  };
}

export const runPasses = (s: Summary) =>
  s.total > 0 && s.failed === 0 && s.blindAccuracy >= BLIND_MIN_ACCURACY;

export function parseJudge(text: string): JudgeScores {
  const raw = JSON.parse(text) as Record<string, unknown>;
  for (const k of SCORE_KEYS) {
    const v = raw[k];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 5) {
      throw new Error(`judge score "${k}" must be a whole number 1–5, got ${JSON.stringify(v)}`);
    }
  }
  return {
    style: raw.style as number,
    sameRoom: raw.sameRoom as number,
    photoreal: raw.photoreal as number,
    avoid: raw.avoid as number,
    design: raw.design as number,
    reason: String(raw.reason ?? ''),
  };
}

export function parseBlindGuess(text: string, slugs: string[]): string {
  const guess = String((JSON.parse(text) as { style?: unknown }).style ?? '');
  if (!slugs.includes(guess)) throw new Error(`blind judge named an unknown style "${guess}"`);
  return guess;
}
