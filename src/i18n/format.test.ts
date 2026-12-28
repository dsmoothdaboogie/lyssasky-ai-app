import { formatMoney, formatDay } from './format';

describe('formats', () => {
  it('formats money per language', () => {
    expect(formatMoney(500, 'en')).toBe('$5');
    expect(formatMoney(750, 'en')).toBe('$7.50');
    expect(formatMoney(500, 'fr')).toMatch(/^5\s\$$/u);
    expect(formatMoney(750, 'fr')).toMatch(/^7,50\s\$$/u);
  });
  it('formats a day per language in Toronto time', () => {
    expect(formatDay(Date.UTC(2026, 9, 28, 15), 'fr')).toContain('28 oct');
    expect(formatDay(Date.UTC(2026, 9, 28, 15), 'en')).toContain('Oct 28');
  });
});
