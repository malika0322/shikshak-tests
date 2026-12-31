import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

// Never click "Pay / Renew Licence" or "Buy seats" in these tests
test.describe('Licence', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/licence');
    await expect(page.getByRole('heading', { name: 'Licence', exact: true }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('shows the plan and seat details', async ({ page }) => {
    for (const text of ['Teams Pro', 'Annual Licence', 'Days remaining', 'Licensed seats', '250 credits / month']) {
      await expect(page.getByText(text).first()).toBeVisible();
    }
  });

    test('buy button follows the seat number (not clicked)', async ({ page }) => {
    await page.getByRole('spinbutton').fill('12');
    await expect(page.getByText('Buy 12 seats')).toBeVisible();
  });

  test('does not offer more than 250 seats', async ({ page }) => {
    const seats = page.getByRole('spinbutton');
    await seats.fill('300');
    await seats.blur();
    await expect(page.getByText('Buy 300 seats')).toBeHidden();
  });
});
