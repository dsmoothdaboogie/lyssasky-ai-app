import { formatMoney } from '../i18n/format';
import type { Lang } from '../i18n/lang';

/** Formats a cent amount as a price label: 500 -> "$5" (en) or "5 $" (fr); 750 -> "$7.50" / "7,50 $". */
export function formatPrice(cents: number, lang: Lang = 'en'): string {
  return formatMoney(cents, lang);
}
