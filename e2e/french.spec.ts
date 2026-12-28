import { test, expect } from '@playwright/test';
import { FIXTURE_PHOTO, fetchLeadField, runFunnelToResult, setFeatureFlags } from './helpers';

/**
 * French (Québec) regression against the emulator suite. The browser is
 * French (fr-CA), so with config.featureFlags.french on the site opens in
 * French; with it off, the same browser sees English. Serial because the
 * tests flip a shared flag; afterAll leaves it off, as in prod.
 */
test.describe.configure({ mode: 'serial' });
test.use({ locale: 'fr-CA' });

test.afterAll(async ({ request }) => {
  await setFeatureFlags(request, { french: false });
});

test('French funnel from landing to result', async ({ page, request }) => {
  await setFeatureFlags(request, { french: true });

  const { leadId } = await runFunnelToResult(page, {
    lang: 'fr',
    afterStyle: async (p) => {
      // Pick Scandinave explicitly (admin.spec may have added a style that sorts first): its paint, labelled in French.
      await p.getByRole('group', { name: 'Choisissez le style qui vous ressemble' }).getByRole('button', { name: /^Scandinave/ }).click();
      const walls = p.getByRole('group', { name: 'Vos murs' });
      await expect(walls).toBeVisible();
      await expect(walls.getByText(/^Murs\s:$/)).toBeVisible();
      await expect(walls.getByRole('radio', { name: /^Peinture Scandinave/ })).toBeChecked();
    },
  });

  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  expect(await fetchLeadField(request, leadId, 'lang')).toBe('fr');
  expect(await fetchLeadField(request, leadId, 'termsLang')).toBe('fr');

  // The room notes (mock mode saves the French sample notes) and the French walls line.
  await expect(page.getByRole('heading', { name: 'Ce que nous avons remarqué' })).toBeVisible();
  await expect(page.getByText('Donnez plus d’espace au tapis')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ce que nous avons changé dans ce style' })).toBeVisible();
  await expect(page.locator('.result-edits li').first()).toHaveText(/^Repeindre les murs en /);
  await expect(page.getByText(/^Concept IA à titre d’inspiration/)).toBeVisible();

  // The French terms page, linked from the footer.
  await page.goto('/terms');
  await expect(page.getByRole('heading', { name: 'Conditions d’utilisation', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Limitation de responsabilité/ })).toBeVisible();
});

test('the French landing price and room notes read in French', async ({ page, request }) => {
  await setFeatureFlags(request, { french: true });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Obtenir votre Passe Pièce — \d+\s\$$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Obtenir votre Passe Pièce/ }).click();
  await page.locator('#photo-upload').setInputFiles(FIXTURE_PHOTO);
  await page.getByRole('button', { name: 'Passer pour l’instant' }).click();
  await expect(page.getByRole('heading', { name: 'Ce que nous remarquons' })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.room-read-notes li').first()).toContainText('Donnez plus d’espace au tapis');
});

test('switching to EN mid-funnel keeps the photo and answers', async ({ page, request }) => {
  await setFeatureFlags(request, { french: true });
  await page.goto('/');
  await page.getByRole('button', { name: /^Obtenir votre Passe Pièce/ }).click();
  await page.locator('#photo-upload').setInputFiles(FIXTURE_PHOTO);
  await page.getByRole('button', { name: 'Passer pour l’instant' }).click();
  await page.getByRole('button', { name: 'Choisir votre style' }).click({ timeout: 15_000 });

  await expect(page.getByRole('heading', { name: 'Parlez-nous de votre espace' })).toBeVisible();
  await page.getByRole('group', { name: /Quelle pièce allons-nous transformer/ }).getByRole('button', { name: 'Salon' }).click();

  // Switch language: same page, same answers, now English.
  await page.getByRole('group', { name: 'Langue' }).getByRole('button', { name: 'EN' }).click();
  await expect(page.getByRole('heading', { name: 'Tell us about your space' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    page.getByRole('group', { name: 'Which room are we restyling?' }).getByRole('button', { name: 'Living room' }),
  ).toHaveAttribute('aria-pressed', 'true');

  // Finish the questionnaire and email in English; the lead follows the switch.
  const styleGroup = page.getByRole('group', { name: 'Pick a style that speaks to you' });
  await styleGroup.getByRole('button').first().click();
  await page.getByRole('group', { name: "What's the mood?" }).getByRole('button', { name: 'Warm & cozy' }).click();
  await page.getByRole('group', { name: "What's your rough budget for this room?" }).getByRole('button', { name: 'Under $1,000' }).click();
  await page.getByRole('group', { name: 'When are you hoping to start?' }).getByRole('button', { name: 'Just dreaming' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Email address').fill(`e2e-switch-${Date.now()}@example.com`);
  await page.getByRole('checkbox', { name: /I agree to the Terms of Use/ }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/mock-checkout\?lead=/, { timeout: 15_000 });
  // The upload preview made it through (the photo stayed in the funnel) and the lead is English now.
  const leadId = new URL(page.url()).searchParams.get('lead')!;
  await expect(page.getByRole('heading', { name: 'Almost there' })).toBeVisible();
  await expect.poll(() => fetchLeadField(request, leadId, 'lang')).toBe('en');
  expect(await fetchLeadField(request, leadId, 'originalPhotoPath')).toMatch(/original/);
});

test('with French off, a French browser sees English', async ({ page, request }) => {
  await setFeatureFlags(request, { french: false });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'See your room, restyled' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('group', { name: 'Langue' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Language' })).toHaveCount(0);
});
