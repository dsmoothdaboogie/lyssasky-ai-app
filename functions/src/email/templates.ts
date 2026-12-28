import { restylesLeft, INTEREST_LABELS } from '../../../src/domain/pass';
import type { Lead } from '../../../src/domain/types';
import type { Lang } from '../../../src/i18n/lang';
import { formatDay, formatMoney } from '../../../src/i18n/format';
import { EMAIL_MESSAGES } from './messages';

const langOf = (lead: Lead): Lang => (lead.lang === 'fr' ? 'fr' : 'en');

export interface EmailLabels { styleName(slug: string): string; moodLabel(value: string): string }

/**
 * Escapes HTML-significant characters before interpolation into an email.
 * Most rendered values originate from customer-controlled free text, and at
 * go-live the Trigger Email extension sends this HTML as real mail — so
 * without escaping, a customer could inject markup into the inbox.
 */
export function escapeHtml(v: unknown): string {
  if (v === null || v === undefined) return '';
  return String(v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const dateFmt = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' });
export function formatDate(ms: number, lang: Lang = 'en'): string {
  // en-CA renders "Oct 28, 2026" with this option set; French is "28 oct. 2026".
  return lang === 'fr' ? formatDay(ms, 'fr') : dateFmt.format(new Date(ms)).replace('.', '');
}

/** The emailed results link; a French lead's link opens the site in French. */
export function resultUrlFor(leadId: string, lead: Lead, appBaseUrl: string): string {
  const lang = langOf(lead) === 'fr' ? '&lang=fr' : '';
  return `${appBaseUrl}/result?lead=${encodeURIComponent(leadId)}&token=${encodeURIComponent(lead.leadToken)}${lang}`;
}

function perkBlock(lead: Lead): string {
  if (!lead.perk) return '';
  const lang = langOf(lead);
  const m = EMAIL_MESSAGES[lang];
  return `
    <p><strong>${escapeHtml(m.perkTitle)}</strong>${escapeHtml(m.perkChat)}<strong>${escapeHtml(m.perkOff(String(lead.perk.discountPct)))}</strong>${escapeHtml(m.perkServices(formatMoney(25000, lang), formatMoney(65000, lang)))}<strong>${escapeHtml(lead.perk.code)}</strong>${escapeHtml(m.perkUntil(formatDate(lead.perk.validUntil, lang)))}</p>`;
}

const lookLabel = (l: { styleSlug: string; colorMood: string }, labels: EmailLabels) =>
  `${labels.styleName(l.styleSlug)} · ${labels.moodLabel(l.colorMood)}`;

export function renderResultReadyHtml(lead: Lead, resultUrl: string): string {
  const lang = langOf(lead);
  const m = EMAIL_MESSAGES[lang];
  const left = lead.pass ? restylesLeft(lead) : 0;
  const passLine = lead.pass
    ? `<p>${escapeHtml(m.passLineStart)}<strong>${escapeHtml(m.restylesLeft(left))}</strong>${escapeHtml(m.passLineEnd(formatDate(lead.pass.expiresAt, lang)))}</p>`
    : '';
  return `
    <h2>${escapeHtml(m.resultReadyTitle)}</h2>
    <p>${escapeHtml(m.resultReadyIntro)}</p>
    <p><a href="${escapeHtml(resultUrl)}">${escapeHtml(resultUrl)}</a></p>
    ${passLine}
    ${perkBlock(lead)}
  `.trim();
}

export function renderPassExpiringHtml(lead: Lead, resultUrl: string, labels: EmailLabels): string {
  const m = EMAIL_MESSAGES[langOf(lead)];
  const looks = (lead.looks ?? []).map((l) => `<li>${escapeHtml(lookLabel(l, labels))}</li>`).join('');
  return `
    <h2>${escapeHtml(m.passExpiringTitle)}</h2>
    <p>${escapeHtml(m.passExpiringIntro)}</p>
    <ul>${looks}</ul>
    <p><a href="${escapeHtml(resultUrl)}">${escapeHtml(m.seeLooks)}</a></p>
    <p>${escapeHtml(m.passExpiringCta)}</p>
    ${perkBlock(lead)}
  `.trim();
}

export function renderBookingHtml(leadId: string, lead: Lead, appBaseUrl: string, labels: EmailLabels): string {
  const leadUrl = `${appBaseUrl}/admin/leads/${leadId}`;
  const answersList = lead.answers
    ? Object.entries(lead.answers)
        .map(([key, value]) => `<li><strong>${escapeHtml(key)}:</strong> ${escapeHtml(value)}</li>`)
        .join('')
    : '<li>No questionnaire answers on file</li>';
  const booking = lead.booking;
  const interest = booking?.interest ? (INTEREST_LABELS[booking.interest] ?? 'n/a') : 'n/a';
  const perk = lead.perk
    ? `<p><strong>Room Pass holder</strong> — ${escapeHtml(lead.perk.discountPct)}% off with code <strong>${escapeHtml(lead.perk.code)}</strong>, valid until ${escapeHtml(formatDate(lead.perk.validUntil))}${lead.perk.redeemedAt ? ' (already redeemed)' : ''}.</p>`
    : '';
  const looks = (lead.looks ?? []).map((l) => `<li>${escapeHtml(lookLabel(l, labels))}</li>`).join('');

  return `
    <h2>New booking from ${lead.email ? escapeHtml(lead.email) : 'unknown customer'}</h2>
    <p><strong>Customer email:</strong> ${lead.email ? escapeHtml(lead.email) : 'n/a'}</p>
    <p><strong>Interested in:</strong> ${escapeHtml(interest)}</p>
    <p><strong>Customer language:</strong> ${langOf(lead) === 'fr' ? 'French' : 'English'}</p>
    ${perk}
    <h3>Looks they tried</h3>
    <ul>${looks || '<li>n/a</li>'}</ul>
    <h3>Questionnaire answers</h3>
    <ul>${answersList}</ul>
    <h3>Feedback on the design</h3>
    <p><strong>Rating:</strong> ${lead.rating !== undefined && lead.rating !== null ? escapeHtml(lead.rating) : 'n/a'}</p>
    <p><strong>What would you change:</strong> ${lead.feedback ? escapeHtml(lead.feedback) : 'n/a'}</p>
    <h3>Booking details</h3>
    <p><strong>Name:</strong> ${booking?.name ? escapeHtml(booking.name) : 'n/a'}</p>
    <p><strong>Phone:</strong> ${booking?.phone ? escapeHtml(booking.phone) : 'n/a'}</p>
    <p><strong>Note:</strong> ${booking?.note ? escapeHtml(booking.note) : 'n/a'}</p>
    <p><a href="${leadUrl}">${leadUrl}</a></p>
  `.trim();
}
