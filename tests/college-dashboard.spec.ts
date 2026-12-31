import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('college dashboard shows its main sections', async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/school');
  await expect(page.getByText('What to do next')).toBeVisible({ timeout: 30_000 });

  for (const text of [
    "Principal's Seat Balance",
    'Seats in use',
    'Faculty Seat Credit Allowances',
    'Institutional Tool Pricing',
    'Recent College Tool Usage',
    'Licence details',
  ]) {
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await page.waitForTimeout(5_000);
});
