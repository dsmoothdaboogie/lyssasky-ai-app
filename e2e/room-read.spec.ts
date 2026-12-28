import { test, expect } from '@playwright/test';
import { runFunnelToResult } from './helpers';

/**
 * The room-read path: the customer fills the about-your-room step, sees
 * Marjorie's three notes (mock notes in the emulator), keeps the style's
 * paint for their walls, and the result shows the notes, this look's change
 * list, the wall colour and their challenge in the booking card.
 */
test('intake, room read and wall colour carry through to the result', async ({ page }) => {
  await runFunnelToResult(page, {
    intake: { challenges: ['Too dark', 'Small space'], change: 'Brighter, please', keep: 'My armchair' },
    afterStyle: async (p) => {
      // Pick Scandinavian explicitly: admin.spec may have added a style that sorts first.
      await p.getByRole('group', { name: 'Pick a style that speaks to you' }).getByRole('button', { name: /^Scandinavian/ }).click();
      const walls = p.getByRole('group', { name: 'Your walls' });
      await expect(walls).toBeVisible();
      // Seeded Scandinavian main paint: Benjamin Moore Classic Gray OC-23.
      await expect(walls.getByRole('radio', { name: /Scandinavian paint/ })).toBeChecked();
      await expect(walls.getByText('Benjamin Moore Classic Gray OC-23')).toBeVisible();
    },
  });

  await expect(page.getByRole('heading', { name: 'What we noticed' })).toBeVisible();
  await expect(page.getByText('Give the rug more room')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What we changed in this look' })).toBeVisible();
  await expect(page.getByText(/^Repaint the walls in Benjamin Moore Classic Gray OC-23, an /)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your wall colour' })).toBeVisible();
  await expect(page.getByText('Close to the colour shown — screens and lighting vary.')).toBeVisible();
  await expect(page.getByText('You said “Too dark” is your biggest challenge.', { exact: false })).toBeVisible();
  await expect(page.getByText(/AI concept for inspiration — not a design plan/)).toBeVisible();
});

test('the Terms of Use page is public and linked from the funnel', async ({ page }) => {
  await page.goto('/upload');
  const link = page.getByRole('contentinfo').getByRole('link', { name: 'Terms of Use' });
  await expect(link).toHaveAttribute('href', '/terms');
  await page.goto('/terms');
  await expect(page.getByRole('heading', { name: 'Terms of Use', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Limitation of liability/ })).toBeVisible();
});

test('the Privacy Policy is public, linked from the funnel, and the upload step says Google AI processes the photo', async ({ page }) => {
  await page.goto('/upload');
  await expect(page.getByText(/Your photo is processed by Google's AI and stored on Google Cloud/)).toBeVisible();
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Where it is stored/ })).toBeVisible();
});
