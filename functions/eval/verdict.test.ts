import { describe, it, expect } from 'vitest';
import { judgePasses, casePasses, summarize, runPasses, parseJudge, parseBlindGuess } from './verdict';
import type { CaseResult } from './verdict';

const scores = { style: 5, sameRoom: 4, photoreal: 5, avoid: 4, design: 4, reason: 'Clear Japandi.' };
const ok = { name: 'framing' as const, ok: true, detail: '' };
const base: CaseResult = {
  room: 'kitchen', styleSlug: 'japandi', styleName: 'Japandi',
  checks: [ok], judge: scores, blindGuess: 'japandi', durationMs: 1,
};

describe('judgePasses', () => {
  it('needs 4 or more on every score', () => {
    expect(judgePasses(scores)).toBe(true);
    expect(judgePasses({ ...scores, sameRoom: 3 })).toBe(false);
    expect(judgePasses({ ...scores, design: 3 })).toBe(false);
  });
});

describe('casePasses', () => {
  it('passes when checks and judge pass', () => expect(casePasses(base)).toBe(true));
  it('fails on an error', () => expect(casePasses({ ...base, error: 'timeout' })).toBe(false));
  it('fails on a failed check', () =>
    expect(casePasses({ ...base, checks: [{ ...ok, ok: false }] })).toBe(false));
  it('fails when the judge did not run', () => expect(casePasses({ ...base, judge: undefined })).toBe(false));
  it('does not fail just because the blind guess was wrong', () =>
    expect(casePasses({ ...base, blindGuess: 'scandi' })).toBe(true));
});

describe('summarize / runPasses', () => {
  it('counts passes and blind-guess accuracy', () => {
    const s = summarize([base, { ...base, styleSlug: 'boho', blindGuess: 'coastal' }, { ...base, error: 'x', blindGuess: undefined }]);
    expect(s).toMatchObject({ total: 3, passed: 2, failed: 1, blindCorrect: 1, blindTotal: 2 });
    expect(s.blindAccuracy).toBe(0.5);
  });

  it('passes the run only when every case passes and blind accuracy is at least 75%', () => {
    expect(runPasses(summarize([base, base, base, base]))).toBe(true);
    expect(runPasses(summarize([base, { ...base, error: 'x' }]))).toBe(false);
    expect(runPasses(summarize([base, { ...base, styleSlug: 'boho', blindGuess: 'coastal' }]))).toBe(false);
  });
});

describe('parseJudge', () => {
  it('reads the judge JSON', () => expect(parseJudge(JSON.stringify(scores))).toEqual(scores));
  it('rejects scores outside 1–5 or missing', () => {
    expect(() => parseJudge(JSON.stringify({ ...scores, style: 7 }))).toThrow(/style/);
    expect(() => parseJudge(JSON.stringify({ ...scores, avoid: undefined }))).toThrow(/avoid/);
    expect(() => parseJudge(JSON.stringify({ ...scores, design: undefined }))).toThrow(/design/);
  });
  it('rejects text that is not JSON', () => expect(() => parseJudge('Looks great!')).toThrow());
});

describe('parseBlindGuess', () => {
  it('returns a known slug and rejects anything else', () => {
    expect(parseBlindGuess('{"style":"boho"}', ['boho', 'coastal'])).toBe('boho');
    expect(() => parseBlindGuess('{"style":"art_deco"}', ['boho', 'coastal'])).toThrow(/art_deco/);
  });
});
