import { describe, it, expect } from 'vitest';
import { DESIGN_RULES, designRulesText, PROPORTION_REMINDER } from './designRules';

describe('DESIGN_RULES', () => {
  it('covers the placement and scale basics a designer checks first', () => {
    const areas = DESIGN_RULES.map((g) => g.area);
    for (const a of ['Layout and flow', 'Scale and proportion', 'Rugs', 'Art and walls', 'Lighting']) {
      expect(areas).toContain(a);
    }
    expect(DESIGN_RULES.every((g) => g.rules.length > 0)).toBe(true);
  });
});

describe('designRulesText', () => {
  const text = designRulesText();
  it('gives one line per area with concrete measurements', () => {
    expect(text).toHaveLength(DESIGN_RULES.length);
    expect(text.join('\n')).toMatch(/front legs/);
    expect(text.join('\n')).toMatch(/57/);
    expect(text.join('\n')).toMatch(/two-thirds/);
  });
});

describe('PROPORTION_REMINDER', () => {
  it('is one short line for the image model', () => {
    expect(PROPORTION_REMINDER).toMatch(/rug/i);
    expect(PROPORTION_REMINDER.split('\n')).toHaveLength(1);
  });
});
