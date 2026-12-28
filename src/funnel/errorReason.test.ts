import { describe, it, expect } from 'vitest';
import { errorText, ERROR_REASONS } from './errorReason';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';

const withReason = (reason: unknown) => Object.assign(new Error('server text'), { code: 'functions/failed-precondition', details: { reason } });

describe('errorText', () => {
  it('errorText maps each reason to the active language', () => {
    for (const reason of ERROR_REASONS) {
      expect(errorText(withReason(reason), en)).toBe(en.errors[reason]);
      expect(errorText(withReason(reason), fr)).toBe(fr.errors[reason]);
    }
    expect(errorText(withReason('pass_ended'), fr)).toBe('Votre Passe Pièce est terminée');
  });

  it('unknown or missing reason gives the generic message', () => {
    expect(errorText(withReason('nope'), fr)).toBe(fr.errors.generic);
    expect(errorText(withReason('generic'), en)).toBe(en.errors.generic);
    expect(errorText(withReason('toString'), en)).toBe(en.errors.generic);
    expect(errorText(new Error('deadline-exceeded'), en)).toBe(en.errors.generic);
    expect(errorText(null, en)).toBe(en.errors.generic);
    expect(errorText({ details: null }, en)).toBe(en.errors.generic);
  });
});
