import { LOCALE, type Lang } from './lang';

/** 500 -> "$5" / "5 $"; 750 -> "$7.50" / "7,50 $". */
export function formatMoney(cents: number, lang: Lang): string {
  const dollars = cents / 100;
  if (lang === 'en') return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
  const digits = Number.isInteger(dollars) ? 0 : 2;
  return new Intl.NumberFormat(LOCALE.fr, { style: 'currency', currency: 'CAD', minimumFractionDigits: digits, maximumFractionDigits: digits })
    .format(dollars).replace('CA', '').trim();
}

/** "Oct 28, 2026" / "28 oct. 2026", in Toronto time. */
export function formatDay(ms: number, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' })
    .format(new Date(ms));
}
