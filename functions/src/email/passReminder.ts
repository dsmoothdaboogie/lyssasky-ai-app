import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../admin';
import { DAY_MS } from '../../../src/domain/pass';
import { sendEmailDoc, loadEmailLabels } from './sendEmail';
import { renderPassExpiringHtml, resultUrlFor } from './templates';
import type { Lead } from '../../../src/domain/types';
import type { Lang } from '../../../src/i18n/lang';
import type { EmailLabels } from './templates';
import { EMAIL_MESSAGES } from './messages';

/** Claims the reminder transactionally so overlapping runs never double-send. */
function isEligible(lead: Lead, now: number): boolean {
  return (
    !lead.remindedAt && !lead.booking && !!lead.email &&
    (lead.looks ?? []).length > 0 &&
    (lead.timestamps?.paid ?? 0) <= now - DAY_MS
  );
}

async function claimReminder(leadId: string, now: number): Promise<Lead | null> {
  const ref = db.collection('leads').doc(leadId);
  return db.runTransaction(async (tx) => {
    const lead = (await tx.get(ref)).data() as Lead | undefined;
    if (!lead || !isEligible(lead, now)) return null;
    tx.update(ref, { remindedAt: Date.now() });
    return lead;
  });
}

export async function sendPassReminders(now: number): Promise<number> {
  const snap = await db.collection('leads')
    .where('pass.expiresAt', '>', now)
    .where('pass.expiresAt', '<=', now + DAY_MS)
    .get();
  const candidates = snap.docs.filter((d) => isEligible(d.data() as Lead, now));
  if (candidates.length === 0) return 0;

  // Labels per language, loaded once each and only if a lead needs them.
  const labelCache = new Map<Lang, Promise<EmailLabels>>();
  const labelsFor = (lang: Lang) => {
    if (!labelCache.has(lang)) labelCache.set(lang, loadEmailLabels(lang));
    return labelCache.get(lang)!;
  };
  const appBaseUrl = process.env.APP_BASE_URL ?? 'http://localhost:5173';
  let sent = 0;
  for (const doc of candidates) {
    try {
      const lead = await claimReminder(doc.id, now);
      if (!lead) continue;
      const lang: Lang = lead.lang === 'fr' ? 'fr' : 'en';
      await sendEmailDoc({
        to: lead.email!,
        subject: EMAIL_MESSAGES[lang].passExpiringSubject,
        html: renderPassExpiringHtml(lead, resultUrlFor(doc.id, lead, appBaseUrl), await labelsFor(lang)),
        kind: 'pass_expiring',
        leadId: doc.id,
      });
      sent += 1;
    } catch (err) {
      console.error(`sendPassReminders: lead ${doc.id} failed`, err);
    }
  }
  return sent;
}

export const passReminderSchedule = onSchedule('every 60 minutes', async () => {
  await sendPassReminders(Date.now());
});
