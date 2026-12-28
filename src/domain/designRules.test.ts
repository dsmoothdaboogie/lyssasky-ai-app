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

describe('DESIGN_RULES additions', () => {
  it('covers the gaps seen in testing and other everyday standards', () => {
    const text = designRulesText().join('\n');
    expect(text).toMatch(/keep the hearth clear/);
    expect(text).toMatch(/runner goes in the work aisle .*never under the stools/);
    expect(text).toMatch(/clear seasonal and holiday decor/);
    expect(text).toMatch(/furniture in front of a window stays below the sill/);
    expect(text).toMatch(/warm white light \(2700–3000K\)/);
    expect(text).toMatch(/repeat each accent colour at least three times/);
    expect(text).toMatch(/one focal piece per room/);
  });
});

describe('PROPORTION_REMINDER', () => {
  it('is one short line for the image model', () => {
    expect(PROPORTION_REMINDER).toMatch(/rug/i);
    expect(PROPORTION_REMINDER.split('\n')).toHaveLength(1);
  });

  it('spells out the placements the image model got wrong in testing', () => {
    expect(PROPORTION_REMINDER).toMatch(/lower two-thirds of the bed/);
    expect(PROPORTION_REMINDER).toMatch(/nothing in front of a fireplace/i);
    expect(PROPORTION_REMINDER).toMatch(/30–36 in/);
    expect(PROPORTION_REMINDER).toMatch(/chairs angled toward each other/i);
  });
});
