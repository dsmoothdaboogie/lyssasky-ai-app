import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { StylePicker } from './StylePicker';
import { useFunnelState } from './useFunnelState';
import {
  fetchLead, getImageUrl, apiSubmitFeedback, apiRestyle, apiGetResultByToken,
  fetchActiveStyles, fetchAppConfig,
} from '../firebase/api';
import { ensureAnonymousAuth } from '../firebase/client';
import { isPassExpired, isPerkValid, restylesLeft } from '../domain/pass';
import { isChallenge } from '../domain/intake';
import { ResultNotes } from './ResultNotes';
import { useLang } from '../i18n/useLang';
import { localized } from '../i18n/lang';
import type { Lang } from '../i18n/lang';
import { formatMoney } from '../i18n/format';
import { errorText } from './errorReason';
import type { ChangeNote, LeadPass, LeadPerk, LeadStatus, PaintColour, RoomRead, Style, QuestionOption } from '../domain/types';

const RATINGS = [1, 2, 3, 4, 5];
const SHORT_DATE: Record<Lang, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Toronto' }),
  fr: new Intl.DateTimeFormat('fr-CA', { month: 'short', day: 'numeric', timeZone: 'America/Toronto' }),
};
const fmtDay = (ms: number, lang: Lang) => SHORT_DATE[lang].format(new Date(ms));

interface ViewLook { url: string; styleSlug?: string; colorMood?: string; edits?: string[]; editsDisplay?: string[]; changes?: ChangeNote[]; changesLang?: Lang; paint?: PaintColour | null }
interface View {
  status: LeadStatus;
  looks: ViewLook[];
  roomRead: RoomRead | null;
  challenges: string[];
  pass: LeadPass | null;
  perk: LeadPerk | null;
}

/** Normalizes an owned lead into the same shape the token callable returns. */
async function loadOwnedView(leadId: string): Promise<{ view: View; originalPath?: string } | null> {
  const lead = await fetchLead(leadId);
  if (!lead || lead.generatedImagePaths.length === 0) return null;
  const source = lead.looks?.length
    ? lead.looks
    : lead.generatedImagePaths.map((imagePath) => ({ imagePath, styleSlug: undefined, colorMood: undefined }));
  const looks = await Promise.all(
    source.map(async (l) => ({
      url: await getImageUrl(l.imagePath), styleSlug: l.styleSlug, colorMood: l.colorMood,
      edits: 'edits' in l ? l.edits : undefined, editsDisplay: 'editsDisplay' in l ? l.editsDisplay : undefined,
      changes: 'changes' in l ? l.changes : undefined, changesLang: 'changesLang' in l ? l.changesLang : undefined,
      paint: 'paint' in l ? l.paint : undefined,
    })),
  );
  return {
    view: {
      status: lead.status, looks, pass: lead.pass ?? null, perk: lead.perk ?? null,
      roomRead: lead.roomRead ?? null, challenges: lead.intake?.challenges ?? [],
    },
    originalPath: lead.originalPhotoPath,
  };
}

/**
 * Reads a lead through the token callable (the emailed link's credential). It
 * returns already-resolved download URLs (resolved server-side with the Admin
 * SDK, since a non-owner uid can't resolve `leads/{ownerUid}/generated/*`
 * paths itself via getImageUrl) — so there is no before photo here.
 */
async function loadTokenView(leadId: string, token: string): Promise<View | null> {
  const result = await apiGetResultByToken(leadId, token);
  const looks: ViewLook[] = result.looks.length ? result.looks : result.imageUrls.map((url) => ({ url }));
  if (looks.length === 0) return null;
  return {
    status: result.status, looks, pass: result.pass, perk: result.perk,
    roomRead: result.roomRead ?? null, challenges: result.challenges ?? [],
  };
}

/**
 * Reached three ways:
 *  1. From WaitScreen once generation finishes (in-memory funnel state
 *     intact) — `leadId` comes from `useFunnelState()`.
 *  2. Directly via a `?lead=` link after a reload on the SAME device/session
 *     — falls back to the query param, same pattern as WaitScreen, and reads
 *     the lead with `fetchLead` (Firestore rules allow the owning
 *     `ownerUid`).
 *  3. The emailed cross-device link, `?lead=...&token=...` — opened on a
 *     brand-new device, this anonymous uid is NOT the lead's owner (it's a
 *     fresh uid), so `fetchLead` would be denied by firestore.rules. Instead
 *     this reads via the public `getResultByToken` callable, which trusts
 *     the opaque `leadToken` as the credential. That same token authorizes
 *     `restyle` and `submitFeedback` server-side (`assertOwnerOrToken`), so
 *     this "token-authorized" mode has the full controls: it passes the token
 *     to those callables, re-reads via the token callable afterwards, and
 *     links to `/book` with the token. On the owner's own device the owned
 *     read succeeds first and the token is not needed.
 *
 * Generation is already done by the time this page loads, so a one-shot
 * fetch is enough in every case (no need for the realtime `watchLead`
 * subscription WaitScreen uses).
 */
export function ResultStep() {
  const [searchParams] = useSearchParams();
  const { leadId: stateLeadId, setLeadId, originalPhotoPreviewUrl } = useFunnelState();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const fmt = (ms: number) => fmtDay(ms, lang);

  const urlLeadId = searchParams.get('lead');
  const token = searchParams.get('token');
  const tokenMode = Boolean(urlLeadId && token);
  // Token links start unresolved; the load effect settles them as either owned
  // (this device's anonymous uid owns the lead) or token-authorized.
  const [owned, setOwned] = useState(!tokenMode);
  const [tokenAuthorized, setTokenAuthorized] = useState(false);
  const canAct = owned || tokenAuthorized;
  const actToken = tokenAuthorized && token ? token : undefined;

  const leadId = stateLeadId ?? urlLeadId;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(originalPhotoPreviewUrl);

  const [styles, setStyles] = useState<Style[]>([]);
  const [moods, setMoods] = useState<QuestionOption[]>([]);

  const [rating, setRating] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [restyling, setRestyling] = useState(false);
  const [restyleError, setRestyleError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const lookRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applyView = useCallback((v: View) => {
    setView(v);
    setCurrentIndex(v.looks.length - 1);
  }, []);

  useEffect(() => {
    if (!leadId) return undefined;

    let cancelled = false;

    (async () => {
      try {
        await ensureAnonymousAuth();

        // Labels for looks (style names, mood labels) — best-effort.
        Promise.all([fetchActiveStyles(), fetchAppConfig()])
          .then(([s, cfg]) => {
            if (cancelled || !mountedRef.current) return;
            setStyles(s);
            setMoods(cfg.questionnaire.find((q) => q.id === 'colorMood')?.options ?? []);
          })
          .catch(() => {});

        let ownedView: Awaited<ReturnType<typeof loadOwnedView>> = null;
        if (tokenMode && token) {
          // Emailed link opened on the customer's own device: the anonymous uid
          // is the lead's owner, so try the full owned view first.
          try {
            ownedView = await loadOwnedView(leadId);
          } catch {
            ownedView = null; // not the owner (or unreadable) — fall back to the token read
          }
        }

        if (tokenMode && token && !ownedView) {
          // Emailed cross-device link: this uid doesn't own the lead, so read
          // via the token-authenticated callable instead of fetchLead. Nothing
          // to claim into funnel state; the token itself authorizes actions.
          const tokenView = await loadTokenView(leadId, token);
          if (cancelled || !mountedRef.current) return;

          if (!tokenView) {
            setLoadError(t.result.notFound);
            setLoading(false);
            return;
          }

          setTokenAuthorized(true);
          applyView(tokenView);
          setLoading(false);
          return;
        }

        if (!(tokenMode && token)) ownedView = await loadOwnedView(leadId);
        if (cancelled || !mountedRef.current) return;

        if (!ownedView) {
          setLoadError(t.result.notFound);
          setLoading(false);
          return;
        }

        setOwned(true);
        setLeadId(leadId);
        applyView(ownedView.view);

        if (!originalPhotoPreviewUrl && ownedView.originalPath) {
          try {
            const before = await getImageUrl(ownedView.originalPath);
            if (!cancelled && mountedRef.current) setBeforeUrl(before);
          } catch {
            // Before photo is a nice-to-have — don't block the reveal on it.
          }
        }

        setLoading(false);
      } catch {
        if (cancelled || !mountedRef.current) return;
        setLoadError(t.errors.generic);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId, tokenMode, token]);

  const styleName = useMemo(() => new Map(styles.map((s) => [s.slug, localized(s.name, s.nameFr, lang)])), [styles, lang]);
  const moodLabel = useMemo(() => new Map(moods.map((m) => [m.value, localized(m.label, m.labelFr, lang)])), [moods, lang]);
  const labelOf = (l: ViewLook) =>
    l.styleSlug && l.colorMood
      ? `${styleName.get(l.styleSlug) ?? l.styleSlug} · ${moodLabel.get(l.colorMood) ?? l.colorMood}`
      : null;

  if (!leadId) {
    return (
      <FunnelLayout>
        <section>
          <h1>{t.wait.missingTitle}</h1>
          <p>{t.wait.missingBody}</p>
          <Link to="/" className="btn btn-primary">
            {t.wait.startOver}
          </Link>
        </section>
      </FunnelLayout>
    );
  }

  const bookPath = actToken
    ? `/book?lead=${encodeURIComponent(leadId)}&token=${encodeURIComponent(actToken)}`
    : `/book?lead=${encodeURIComponent(leadId)}`;
  const reload = async (): Promise<View | null> =>
    actToken ? loadTokenView(leadId, actToken) : (await loadOwnedView(leadId))?.view ?? null;

  const handleSubmit = async () => {
    if (rating === null) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      if (actToken) await apiSubmitFeedback(leadId, rating, feedback, actToken);
      else await apiSubmitFeedback(leadId, rating, feedback);
      if (!mountedRef.current) return;
      navigate(bookPath);
    } catch {
      if (!mountedRef.current) return;
      setSubmitError(t.errors.generic);
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const handleRestyle = async (styleSlug: string, colorMood: string) => {
    setRestyleError(null);
    setRestyling(true);
    try {
      if (actToken) await apiRestyle(leadId, styleSlug, colorMood, actToken);
      else await apiRestyle(leadId, styleSlug, colorMood);
      const refreshed = await reload();
      if (!mountedRef.current) return;
      if (refreshed) applyView(refreshed);
      setPickerOpen(false);
      const el = lookRef.current;
      if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      if (!mountedRef.current) return;
      setRestyleError(errorText(err, t));
      // The server may have finished after the client gave up — show any look
      // that landed and the true restyle count. Best-effort only.
      try {
        const refreshed = await reload();
        if (mountedRef.current && refreshed) applyView(refreshed);
      } catch {
        // Keep the error shown; the refresh is a nicety.
      }
    } finally {
      if (mountedRef.current) setRestyling(false);
    }
  };

  if (loading) {
    return (
      <FunnelLayout>
        <p role="status">{t.result.loading}</p>
      </FunnelLayout>
    );
  }

  if (loadError || !view) {
    return (
      <FunnelLayout>
        <section>
          <h1>{t.result.almostThere}</h1>
          <p role="alert">{loadError ?? t.errors.generic}</p>
        </section>
      </FunnelLayout>
    );
  }

  const now = Date.now();
  const current = view.looks[currentIndex];
  const currentLabel = labelOf(current);
  const afterUrl = current.url;
  const hasPass = view.pass !== null;
  const left = view.pass ? restylesLeft({ pass: view.pass }) : 0;
  const expired = view.pass !== null && isPassExpired({ pass: view.pass }, now);
  const passOpen = view.pass !== null && !expired && left > 0;
  const showPerk = view.perk !== null && isPerkValid({ perk: view.perk }, now);
  const tried = new Set(view.looks.map((l) => l.styleSlug).filter((s): s is string => !!s));
  const lookCount = view.looks.length;

  let passStatus = '';
  if (view.pass) {
    if (expired) passStatus = t.result.passEnded;
    else if (left === 0) passStatus = t.result.noneLeft(fmt(view.pass.expiresAt));
    else passStatus = t.result.left(left, fmt(view.pass.expiresAt));
  }

  return (
    <FunnelLayout>
      <section>
        {currentLabel && <p className="eyebrow">{currentLabel}</p>}
        <h1>
          {t.result.title}<em>{t.result.titleEm}</em>
        </h1>
        <p>{t.result.lede}</p>

        <div ref={lookRef}>
        {beforeUrl && afterUrl && (
          <div className="result-compare">
            <BeforeAfterSlider
              beforeSrc={beforeUrl}
              afterSrc={afterUrl}
              beforeAlt={t.result.beforeAlt}
              afterAlt={t.result.afterAlt}
            />
            <p className="compare-hint" aria-hidden="true">{t.result.dragHint}</p>
          </div>
        )}

        {!(beforeUrl && afterUrl) && afterUrl && (
          <img src={afterUrl} alt={t.result.imageAlt} className="result-image" />
        )}
        <p className="text-muted ai-caption">{t.result.caption}</p>

        </div>

        {lookCount > 1 && (
          <div aria-label={t.result.yourLooks} role="group" style={{ marginBottom: 'var(--space-4)' }}>
            <h2>{t.result.yourLooks}</h2>
            <div className="look-strip">
              {view.looks.map((l, i) => (
                <button
                  key={l.url}
                  type="button"
                  aria-pressed={i === currentIndex}
                  aria-label={t.result.lookLabel(i + 1, labelOf(l))}
                  onClick={() => setCurrentIndex(i)}
                  className="look-thumb"
                >
                  <img src={l.url} alt="" />
                </button>
              ))}
            </div>
          </div>
        )}

        <ResultNotes
          notes={view.roomRead?.notes} notesDisplay={view.roomRead?.notesDisplay}
          edits={current.edits} editsDisplay={current.editsDisplay} changes={current.changes} changesLang={current.changesLang} paint={current.paint}
        />

        {hasPass && (
          <p className="meta">{passStatus}</p>
        )}

        {canAct && passOpen && !pickerOpen && (
          <Button variant="secondary" onClick={() => setPickerOpen(true)} style={{ width: '100%' }}>
            {t.result.tryAnother}
          </Button>
        )}

        {canAct && passOpen && pickerOpen && (
          <div className="card" style={{ padding: 'var(--space-4)', marginTop: 'var(--space-3)' }}>
            {restyling ? (
              <div style={{ textAlign: 'center' }}>
                <div className="wait-animation" aria-hidden="true">
                  <span className="wait-pulse" />
                  <span className="wait-pulse wait-pulse-delay" />
                </div>
                <p role="status">{t.result.stylingNew}</p>
              </div>
            ) : (
              <StylePicker
                styles={styles.map((s) => ({ slug: s.slug, name: localized(s.name, s.nameFr, lang), imageUrl: s.galleryImages[0] }))}
                moods={moods.map((m) => ({ value: m.value, label: localized(m.label, m.labelFr, lang) }))}
                triedStyles={tried}
                busy={restyling}
                onSubmit={(s, m) => void handleRestyle(s, m)}
              />
            )}
            {restyleError && <p role="alert" style={{ marginTop: 'var(--space-3)' }}>{restyleError}</p>}
          </div>
        )}

        {canAct && hasPass && !passOpen && (
          <div style={{ marginTop: 'var(--space-4)', textAlign: 'center' }}>
            <p>{t.result.explored(lookCount)}</p>
            <Link to="/" className="text-muted">{t.result.newPass}</Link>
          </div>
        )}

        {(hasPass || showPerk) && (
          <div className="card card-gift">
            <h2>{t.result.giftTitle}</h2>
            {view.challenges.length > 0 && isChallenge(view.challenges[0]) && (
              <p className="gift-note">{t.result.challengeNote(t.aboutRoom.challenges[view.challenges[0]])}</p>
            )}
            {canAct && view.status === 'booked' && (
              <p className="gift-note">{t.result.booked}</p>
            )}
            {canAct && view.status !== 'booked' && (
              <Link to={bookPath} className="btn btn-on-dark" style={{ width: '100%' }}>
                {t.result.bookCta}
              </Link>
            )}
            {showPerk && (
              <p className="gift-perk">
                {t.result.perk(view.perk!.discountPct, formatMoney(25000, lang), formatMoney(65000, lang))}
                <strong>{view.perk!.code}</strong>{t.result.perkUntil(fmt(view.perk!.validUntil))}
              </p>
            )}
          </div>
        )}

        {canAct && view.status === 'generated' && (
          <>
            <h2>{t.result.ratingQuestion}</h2>
            <div
              role="group"
              aria-label={t.result.ratingQuestion}
              style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}
            >
              {RATINGS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`btn ${rating === n ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                >
                  {n}
                </button>
              ))}
            </div>

            <label htmlFor="result-feedback">
              <h2>{t.result.changeQuestion}</h2>
            </label>
            <textarea
              id="result-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={t.result.changePlaceholder}
              aria-label={t.result.changeQuestion}
            />

            {submitError && (
              <p role="alert" style={{ marginTop: 'var(--space-3)' }}>
                {submitError}
              </p>
            )}

            <Button
              onClick={handleSubmit}
              disabled={rating === null || submitting}
              style={{ marginTop: 'var(--space-4)', width: '100%' }}
            >
              {submitting ? t.result.submitting : t.common.continue}
            </Button>
          </>
        )}

      </section>
    </FunnelLayout>
  );
}
