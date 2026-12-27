import { describe, it, expect } from 'vitest';
import { judgePrompt } from './judge';
import { STYLES } from '../src/seed/styles.data';

describe('judgePrompt', () => {
  const p = judgePrompt(STYLES[0]);
  it('asks for a design score against interior design standards', () => {
    expect(p).toMatch(/- design:/);
    expect(p).toMatch(/front legs/);
    expect(p).toMatch(/rug too small/i);
  });
});
