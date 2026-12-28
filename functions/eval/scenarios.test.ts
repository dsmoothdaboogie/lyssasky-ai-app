import { describe, it, expect } from 'vitest';
import { STYLES } from '../src/seed/styles.data';
import { SCENARIOS, scenarioContext } from './scenarios';
import { isChallenge, MAX_CHALLENGES } from '../../src/domain/intake';

const mt = STYLES.find((s) => s.slug === 'modern_traditional')!;

describe('eval scenarios', () => {
  it('has a scenario per eval room, using real challenge values', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(['bedroom', 'kitchen', 'living-room']);
    for (const s of Object.values(SCENARIOS)) {
      expect(s.intake.challenges.length).toBeGreaterThan(0);
      expect(s.intake.challenges.length).toBeLessThanOrEqual(MAX_CHALLENGES);
      for (const c of s.intake.challenges) expect(isChallenge(c), c).toBe(true);
    }
  });
  it('a custom wall colour becomes the walls edit, quoted', () => {
    const ctx = scenarioContext('bedroom', mt);
    expect(ctx.intake).toEqual(SCENARIOS.bedroom.intake);
    expect(ctx.walls?.edit).toContain(JSON.stringify(SCENARIOS.bedroom.walls.wallColour));
  });
  it('keeping the walls makes them a fixed feature', () => {
    expect(scenarioContext('kitchen', mt).walls?.fixed).toBe('the existing wall colour');
  });
});
