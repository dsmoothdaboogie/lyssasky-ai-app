import { describe, it, expect } from 'vitest';
import { STYLES } from '../src/seed/styles.data';
import { paintLabel } from '../../src/domain/paint';
import { liveContext, caseContext, buildEditPrompt } from './plan';

describe('liveContext', () => {
  it('gives the eval the same walls line customers get: the style main paint', () => {
    const style = STYLES.find((s) => s.slug === 'modern_traditional')!;
    const ctx = liveContext(style);
    const main = style.paint!.find((p) => p.role === 'main')!;
    expect(ctx.walls?.edit).toContain(paintLabel(main));
    const prompt = buildEditPrompt(style, { roomType: 'bedroom', fixed: [], edits: [], tips: [] }, { colorMood: 'neutral_calm' }, { rules: true, context: ctx });
    expect(prompt).toContain(`Repaint the walls in ${paintLabel(main)}`);
  });
});

describe('caseContext', () => {
  const style = STYLES.find((s) => s.slug === 'transitional')!;
  it('without a scenario, is the plain live context (style paint)', () => {
    expect(caseContext('bedroom', style, false)).toEqual(liveContext(style));
  });
  it('with a scenario, carries the customer intake and their wall choice', () => {
    const ctx = caseContext('bedroom', style, true);
    expect(ctx.intake?.challenges).toEqual(['dark', 'unfinished']);
    expect(ctx.walls?.edit).toContain('soft sage green');
  });
  it('falls back to the plain live context for a room with no scenario', () => {
    expect(caseContext('office', style, true)).toEqual(liveContext(style));
  });
});
