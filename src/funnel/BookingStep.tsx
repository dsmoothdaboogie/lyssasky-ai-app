import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { apiGetResultByToken, apiSubmitBooking, fetchAppConfig, fetchLead } from '../firebase/api';
import { ensureAnonymousAuth } from '../firebase/client';
import { BOOKING_INTERESTS, isPerkValid } from '../domain/pass';
import { useLang } from '../i18n/useLang';
import type { BookingInterest, LeadPerk } from '../domain/types';

/**
 * Final funnel screen: a warm lead-capture form (framed as booking a
 * consultation with stylist Marjorie to close the gap between the $5
 * preview and the customer's true vision) plus a Calendly embed so they
 * can pick a time right away. `leadId` is resolved from funnel state
 * first, falling back to the `?lead=` query param, same pattern as
 * ResultStep/WaitScreen. The Calendly URL comes from remote config
 * (`fetchAppConfig`), never hardcoded here.
 */
export function BookingStep() {
  const [searchParams] = useSearchParams();
  const { leadId: stateLeadId } = useFunnelState();
  const { t } = useLang();
  const leadId = stateLeadId ?? searchParams.get('lead');
  // Emailed link: the token authorizes reading the perk/status and booking
  // from a device that doesn't own the lead.
  const token = searchParams.get('token');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [interest, setInterest] = useState<BookingInterest>('chat');
  const [perk, setPerk] = useState<LeadPerk | null>(null);

  const [calendlyUrl, setCalendlyUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const config = await fetchAppConfig();
        if (!cancelled) setCalendlyUrl(config.calendlyUrl);
      } catch {
        // Calendly is a nice-to-have on this screen — the form submission
        // above it is the functional part, so don't block on this.
      }
      if (leadId) {
        try {
          await ensureAnonymousAuth();
          const lead = token ? await apiGetResultByToken(leadId, token) : await fetchLead(leadId);
          const leadPerk = lead?.perk ?? undefined;
          if (!cancelled && leadPerk && isPerkValid({ perk: leadPerk }, Date.now())) setPerk(leadPerk);
          // Already booked (e.g. returning via the emailed link): re-submitting
          // would be an illegal booked -> booked transition, so show the done state.
          if (!cancelled && lead?.status === 'booked') setSubmitted(true);
        } catch { /* perk display is a nice-to-have */ }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [leadId, token]);

  const onNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError(t.booking.nameMissing);
      return;
    }

    if (!leadId) {
      setError(t.errors.generic);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await ensureAnonymousAuth();
      const trimmedPhone = phone.trim();
      const trimmedNote = note.trim();
      const booking = {
        name: trimmedName,
        interest,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        ...(trimmedNote ? { note: trimmedNote } : {}),
      };
      if (token) await apiSubmitBooking(leadId, booking, token);
      else await apiSubmitBooking(leadId, booking);
      setSubmitted(true);
    } catch {
      setError(t.errors.generic);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FunnelLayout step={7} totalSteps={7}>
      <section>
        <h1>{t.booking.title}<em>{t.booking.titleEm}</em></h1>
        <p>{t.booking.lede}</p>
        {perk && (
          <p className="card" style={{ padding: 'var(--space-3)' }}>
            {t.booking.perkStart}<strong>{t.booking.perkOff(perk.discountPct)}</strong>{t.booking.perkMiddle}
            <strong>{perk.code}</strong>{t.booking.perkEnd}
          </p>
        )}

        {submitted ? (
          <p role="status" style={{ marginTop: 'var(--space-4)' }}>
            {t.booking.done}
          </p>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="booking-interest">{t.booking.interestLabel}</label>
            <select
              id="booking-interest"
              value={interest}
              onChange={(e) => setInterest(e.target.value as BookingInterest)}
              disabled={isSubmitting}
            >
              {BOOKING_INTERESTS.map((i) => (
                <option key={i} value={i}>{t.booking.interests[i]}</option>
              ))}
            </select>

            <label htmlFor="booking-name" style={{ marginTop: 'var(--space-3)', display: 'block' }}>{t.booking.name}</label>
            <input
              id="booking-name"
              type="text"
              autoComplete="name"
              placeholder={t.booking.namePlaceholder}
              value={name}
              onChange={onNameChange}
              disabled={isSubmitting}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'booking-error' : undefined}
            />

            <label htmlFor="booking-phone" style={{ marginTop: 'var(--space-3)', display: 'block' }}>
              {t.booking.phone}
            </label>
            <input
              id="booking-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={t.booking.phonePlaceholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isSubmitting}
            />

            <label htmlFor="booking-note" style={{ marginTop: 'var(--space-3)', display: 'block' }}>
              {t.booking.note}
            </label>
            <textarea
              id="booking-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.booking.notePlaceholder}
              disabled={isSubmitting}
            />

            {error && (
              <p role="alert" id="booking-error" style={{ marginTop: 'var(--space-2)' }}>
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              style={{ marginTop: 'var(--space-5)', width: '100%' }}
            >
              {isSubmitting ? t.common.justAMoment : t.booking.submit}
            </Button>
          </form>
        )}

        {calendlyUrl && (
          <div style={{ marginTop: 'var(--space-6)' }}>
            <h2>{t.booking.pickTime}</h2>
            <iframe
              src={calendlyUrl}
              title={t.booking.calendlyTitle}
              style={{ width: '100%', minHeight: '600px', border: 'none' }}
            />
          </div>
        )}
      </section>
    </FunnelLayout>
  );
}
