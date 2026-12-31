import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('Teacher diaries', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/diaries');
    await expect(page.getByRole('heading', { name: 'Teacher diaries' }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('a future date range shows the empty message', async ({ page }) => {
    const dates = page.locator('input[type="date"]');
    await dates.nth(0).fill('2030-01-01');
    await dates.nth(1).fill('2030-01-31');
    await page.getByRole('button', { name: 'Filter' }).click();
    await expect(page.getByText('No diaries handed in for this period.')).toBeVisible();
  });
});
