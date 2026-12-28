import { describe, it, expect } from 'vitest';
import { STYLES } from '../src/seed/styles.data';
import { paintLabel } from '../../src/domain/paint';
import { liveContext, buildEditPrompt } from './plan';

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
