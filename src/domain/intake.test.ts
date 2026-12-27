import { describe, it, expect } from 'vitest';
import { validateIntake, challengeLabel, CHALLENGES } from './intake';

describe('validateIntake', () => {
  it('accepts up to two known challenges and trims text', () =>
    expect(validateIntake({ challenges: ['layout', 'dark'], change: '  more light ', keep: '' }))
      .toEqual({ challenges: ['layout', 'dark'], change: 'more light' }));
  it('rejects an unknown challenge', () => expect(() => validateIntake({ challenges: ['messy'] })).toThrow(/messy/));
  it('rejects more than two challenges', () =>
    expect(() => validateIntake({ challenges: ['layout', 'dark', 'small'] })).toThrow(/2/));
  it('rejects text over 500 characters', () =>
    expect(() => validateIntake({ challenges: [], change: 'x'.repeat(501) })).toThrow(/500/));
  it('rejects a non-object or non-array challenges', () => {
    expect(() => validateIntake('hi')).toThrow();
    expect(() => validateIntake({ challenges: 'layout' })).toThrow();
  });
  it('drops duplicate challenges', () =>
    expect(validateIntake({ challenges: ['dark', 'dark'] })).toEqual({ challenges: ['dark'] }));
});

describe('challengeLabel', () => {
  it('labels a challenge', () => expect(challengeLabel('layout')).toBe("Layout doesn't work"));
  it('has the eight fixed challenges', () =>
    expect(CHALLENGES.map((c) => c.value)).toEqual(['cluttered', 'layout', 'dark', 'unfinished', 'colours', 'small', 'not_me', 'kids_pets']));
});
