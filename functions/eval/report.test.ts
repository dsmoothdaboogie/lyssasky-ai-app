import { describe, it, expect } from 'vitest';
import { renderReport } from './report';
import type { CaseResult } from './verdict';

const pass: CaseResult = {
  room: 'kitchen', styleSlug: 'japandi', styleName: 'Japandi', outputFile: 'kitchen/japandi.png',
  checks: [{ name: 'framing', ok: true, detail: 'ratio 0.56 vs 0.56' }],
  judge: { style: 5, sameRoom: 5, photoreal: 4, avoid: 5, design: 4, reason: 'Calm <oak> & linen' },
  blindGuess: 'japandi', durationMs: 8000,
};
const fail: CaseResult = { ...pass, styleSlug: 'boho', styleName: 'Boho', outputFile: undefined, judge: undefined, blindGuess: undefined, error: 'Gemini returned no image' };

const html = renderReport({
  runAt: '2026-12-27T12:00:00Z', imageModel: 'img-model', judgeModel: 'judge-model',
  rooms: [{ name: 'kitchen', file: 'rooms/kitchen.jpg' }],
  styleNames: { japandi: 'Japandi', boho: 'Boho' },
  results: [pass, fail, { ...pass, styleSlug: 'scandi', styleName: 'Scandinavian', blindGuess: 'japandi' }],
});

describe('renderReport', () => {
  it('shows the before photo and each result image', () => {
    expect(html).toContain('src="rooms/kitchen.jpg"');
    expect(html).toContain('src="kitchen/japandi.png"');
  });
  it('escapes judge text', () => {
    expect(html).toContain('Calm &lt;oak&gt; &amp; linen');
    expect(html).not.toContain('<oak>');
  });
  it('marks failures with their reason, and wrong blind guesses by name', () => {
    expect(html).toContain('Gemini returned no image');
    expect(html).toMatch(/FAIL/);
    expect(html).toMatch(/guessed Japandi/);
  });
  it('summarises the run', () => expect(html).toMatch(/2 of 3 passed/));
  it('lists the planned edits when a result has them', () => {
    const withEdits = renderReport({
      runAt: 'x', imageModel: 'm', judgeModel: 'j', rooms: [{ name: 'kitchen', file: 'k.jpg' }], styleNames: {},
      results: [{ ...pass, edits: ['Replace the stools with oak & rush stools.'] }],
    });
    expect(withEdits).toContain('<li>Replace the stools with oak &amp; rush stools.</li>');
  });
  it('shows the design score', () => expect(html).toMatch(/Design <b>4<\/b>/));
  it('shows the designer tips when a result has them', () => {
    const withTips = renderReport({
      runAt: 'x', imageModel: 'm', judgeModel: 'j', rooms: [{ name: 'kitchen', file: 'k.jpg' }], styleNames: {},
      results: [{ ...pass, tips: ['Go up to an 8×10 rug & tuck the legs on.'] }],
    });
    expect(withTips).toContain('What Marjorie would change');
    expect(withTips).toContain('<li>Go up to an 8×10 rug &amp; tuck the legs on.</li>');
  });
});
