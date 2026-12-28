import { expect } from '@playwright/test';
import type { APIRequestContext, Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURE_PHOTO = path.join(__dirname, 'fixtures', 'room.jpg');

/**
 * Drives the funnel from landing all the way through mock checkout to a
 * completed (mock) generation, landing on `/result?lead={leadId}`. Shared by
 * funnel.spec.ts (which continues on from here to rate + book) and
 * result-token.spec.ts (which uses the resulting leadId to exercise the
 * cross-device emailed-link path) so the funnel-walkthrough steps only live
 * in one place.
 */
export interface FunnelOptions {
  /** Fill the optional about-your-room step; skipped when omitted. */
  intake?: { challenges: string[]; change?: string; keep?: string };
  /** Runs on the questionnaire after the style is picked (e.g. walls choice). */
  afterStyle?: (page: Page) => Promise<void>;
  /** Walk the funnel in French (the browser must be French and the french flag on). */
  lang?: 'fr';
}

/** The labels the walkthrough clicks and checks, per language. Regexes where French uses a no-break space. */
const LABELS = {
  en: {
    landingHeading: 'See your room, restyled',
    landingCta: 'Get your Room Pass — $5',
    aboutHeading: 'Tell Marjorie about your room',
    challengeGroup: /biggest challenge/i,
    changeLabel: 'What would you like to change?',
    keepLabel: 'Anything you love and want to keep?',
    continue: 'Continue',
    skip: 'Skip for now',
    noticeHeading: 'What we notice',
    chooseStyle: 'Choose your style',
    questionnaireHeading: 'Tell us about your space',
    roomGroup: 'Which room are we restyling?',
    livingRoom: 'Living room',
    styleGroup: 'Pick a style that speaks to you',
    moodGroup: "What's the mood?",
    warmCozy: 'Warm & cozy',
    budgetGroup: "What's your rough budget for this room?",
    budget: 'Under $1,000',
    timelineGroup: 'When are you hoping to start?',
    timeline: 'Just dreaming',
    emailLabel: 'Email address',
    agree: /I agree to the Terms of Use/,
    tips: /Send me occasional styling tips/,
    checkoutHeading: 'Almost there',
    simulateSuccess: 'Simulate success',
    resultHeading: 'Your new room, reimagined',
  },
  fr: {
    landingHeading: 'Voyez votre pièce, transformée',
    landingCta: /^Obtenir votre Passe Pièce — \d+\s\$$/,
    aboutHeading: 'Parlez à Marjorie de votre pièce',
    challengeGroup: /plus grand défi/i,
    changeLabel: /Qu’aimeriez-vous changer/,
    keepLabel: /Y a-t-il quelque chose que vous aimez/,
    continue: 'Continuer',
    skip: 'Passer pour l’instant',
    noticeHeading: 'Ce que nous remarquons',
    chooseStyle: 'Choisir votre style',
    questionnaireHeading: 'Parlez-nous de votre espace',
    roomGroup: /Quelle pièce allons-nous transformer/,
    livingRoom: 'Salon',
    styleGroup: 'Choisissez le style qui vous ressemble',
    moodGroup: /Quelle ambiance recherchez-vous/,
    warmCozy: 'Chaleureuse et douillette',
    budgetGroup: /Quel est votre budget approximatif/,
    budget: /^Moins de 1\s000\s\$$/,
    timelineGroup: /Quand aimeriez-vous commencer/,
    timeline: 'Je rêve pour l’instant',
    emailLabel: 'Adresse courriel',
    agree: /J’accepte les Conditions d’utilisation/,
    tips: /conseils déco et des offres/,
    checkoutHeading: 'Presque terminé',
    simulateSuccess: 'Simuler un paiement réussi',
    resultHeading: 'Votre pièce, réinventée',
  },
};

export async function runFunnelToResult(page: Page, opts: FunnelOptions = {}): Promise<{ leadId: string; email: string }> {
  const L = LABELS[opts.lang ?? 'en'];
  // --- Landing ---
  await page.goto('/');
  await expect(page.getByRole('heading', { name: L.landingHeading })).toBeVisible();
  await page.getByRole('button', { name: L.landingCta }).click();

  // --- Upload ---
  await expect(page).toHaveURL(/\/upload$/);
  await page.locator('#photo-upload').setInputFiles(FIXTURE_PHOTO);

  // --- About your room (optional) ---
  await expect(page).toHaveURL(/\/about-room$/, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: L.aboutHeading })).toBeVisible();
  if (opts.intake) {
    const group = page.getByRole('group', { name: L.challengeGroup });
    for (const label of opts.intake.challenges) await group.getByRole('button', { name: label, exact: true }).click();
    if (opts.intake.change) await page.getByLabel(L.changeLabel).fill(opts.intake.change);
    if (opts.intake.keep) await page.getByLabel(L.keepLabel).fill(opts.intake.keep);
    await page.getByRole('button', { name: L.continue }).click();
  } else {
    await page.getByRole('button', { name: L.skip }).click();
  }

  // --- What we notice (mock notes in emulator mode) ---
  await expect(page).toHaveURL(/\/room-read$/);
  await expect(page.getByRole('heading', { name: L.noticeHeading })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.room-read-notes li')).toHaveCount(3);
  await page.getByRole('button', { name: L.chooseStyle }).click();

  // --- Questionnaire ---
  await expect(page).toHaveURL(/\/questionnaire$/, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: L.questionnaireHeading })).toBeVisible();

  await page
    .getByRole('group', { name: L.roomGroup })
    .getByRole('button', { name: L.livingRoom })
    .click();

  const styleGroup = page.getByRole('group', { name: L.styleGroup });
  await expect(styleGroup.getByRole('button').first()).toBeVisible();
  await styleGroup.getByRole('button').first().click();
  if (opts.afterStyle) await opts.afterStyle(page);

  await page
    .getByRole('group', { name: L.moodGroup })
    .getByRole('button', { name: L.warmCozy })
    .click();

  await page
    .getByRole('group', { name: L.budgetGroup })
    .getByRole('button', { name: L.budget })
    .click();

  await page
    .getByRole('group', { name: L.timelineGroup })
    .getByRole('button', { name: L.timeline })
    .click();

  const continueButton = page.getByRole('button', { name: L.continue });
  await expect(continueButton).toBeEnabled();
  await continueButton.click();

  // --- Email ---
  await expect(page).toHaveURL(/\/email$/);
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  await page.getByLabel(L.emailLabel).fill(email);
  await page.getByRole('checkbox', { name: L.agree }).check();
  // Styling-tip emails are opt-in: the box must start unticked (CASL).
  await expect(page.getByRole('checkbox', { name: L.tips })).not.toBeChecked();
  await page.getByRole('button', { name: L.continue }).click();

  // Email submission triggers a full-page redirect (window.location.assign)
  // to the mock checkout page.
  await expect(page).toHaveURL(/\/mock-checkout\?lead=.*session=/, { timeout: 15_000 });

  // --- Mock checkout ---
  await expect(page.getByRole('heading', { name: L.checkoutHeading })).toBeVisible();
  await page.getByRole('button', { name: L.simulateSuccess }).click();

  // --- Wait screen -> result ---
  // Navigates to /wait?lead=... then, once the onLeadPaid trigger finishes
  // mock generation, the realtime subscription pushes us to /result. With
  // the mock provider this can happen in well under a polling interval, so
  // the /wait URL itself isn't asserted on (it can flash by unobserved) —
  // only the eventual, generously-timed landing on /result matters.
  await expect(page).toHaveURL(/\/result\?lead=/, { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: L.resultHeading })).toBeVisible({
    timeout: 30_000,
  });

  const url = new URL(page.url());
  const leadId = url.searchParams.get('lead');
  if (!leadId) throw new Error('Expected a leadId in the /result URL');
  return { leadId, email };
}

/**
 * Reads a lead's opaque `leadToken` straight from the Firestore emulator's
 * REST API, bypassing firestore.rules with the emulator's documented
 * `Authorization: Bearer owner` admin-bypass credential — the same mechanism
 * `@firebase/rules-unit-testing`'s admin app relies on. A plain
 * unauthenticated request would be denied here: firestore.rules only lets
 * the lead's own `ownerUid` or an admin read a `leads/{id}` doc, and this
 * script running outside the browser is neither.
 *
 * Simulates how the real emailed link comes to exist without needing to
 * stand up an actual mail sink: `runGeneration.ts` mails this same
 * `leadToken` to the customer once generation finishes, so reading it here
 * is equivalent to "the customer opens their result-ready email".
 */
export async function fetchLeadToken(request: APIRequestContext, leadId: string): Promise<string> {
  const res = await request.get(
    `http://127.0.0.1:8080/v1/projects/demo-lyssasky/databases/(default)/documents/leads/${leadId}`,
    { headers: { Authorization: 'Bearer owner' } }
  );
  if (!res.ok()) {
    throw new Error(`Failed to read lead ${leadId} from the Firestore emulator (${res.status()})`);
  }
  const body = (await res.json()) as { fields?: { leadToken?: { stringValue?: string } } };
  const token = body.fields?.leadToken?.stringValue;
  if (!token) throw new Error(`Lead ${leadId} has no leadToken field`);
  return token;
}

/**
 * Sets config/app.featureFlags on the Firestore emulator (admin bypass with
 * `Bearer owner`, like fetchLeadToken). Replaces the whole featureFlags map.
 */
export async function setFeatureFlags(request: APIRequestContext, flags: Record<string, boolean>): Promise<void> {
  const fields = Object.fromEntries(Object.entries(flags).map(([k, v]) => [k, { booleanValue: v }]));
  const res = await request.patch(
    'http://127.0.0.1:8080/v1/projects/demo-lyssasky/databases/(default)/documents/config/app?updateMask.fieldPaths=featureFlags',
    { headers: { Authorization: 'Bearer owner' }, data: { fields: { featureFlags: { mapValue: { fields } } } } },
  );
  if (!res.ok()) throw new Error(`Failed to set feature flags on the Firestore emulator (${res.status()})`);
}

/** Reads one string field of a lead from the Firestore emulator (admin bypass). */
export async function fetchLeadField(request: APIRequestContext, leadId: string, field: string): Promise<string | undefined> {
  const res = await request.get(
    `http://127.0.0.1:8080/v1/projects/demo-lyssasky/databases/(default)/documents/leads/${leadId}`,
    { headers: { Authorization: 'Bearer owner' } },
  );
  if (!res.ok()) throw new Error(`Failed to read lead ${leadId} from the Firestore emulator (${res.status()})`);
  const body = (await res.json()) as { fields?: Record<string, { stringValue?: string }> };
  return body.fields?.[field]?.stringValue;
}
