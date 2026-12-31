import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('principal makes a college notice', async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/admin-letter');
  await page.getByText('College notices and letters', { exact: true }).click();

  const subject = 'Winter holiday notice';
  await page.getByPlaceholder('e.g. Tihar holiday').fill(subject);
  await page.getByPlaceholder(/Write the notice/).fill('The college will remain closed on Friday.');
  await page.getByLabel('Signed by (name)').fill('Test Principal');
  await page.getByPlaceholder('e.g. Campus Chief').fill('Campus Chief');

  if (process.env.GENERATE === 'yes') {
    await page.getByRole('button', { name: 'Make the letter' }).click();
    await expect(page.getByText(subject).first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(10_000);
  }
});