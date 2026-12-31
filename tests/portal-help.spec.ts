import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test('help form needs a message before submit', async ({ page }) => {
  await page.goto('/school/staff');
  await page.getByText('Help & Feedback').first().click({ timeout: 30_000 });

  const submit = page.getByRole('button', { name: 'Submit Feedback' });
  await expect(submit).toBeDisabled();

  await page.getByPlaceholder(/Please describe what happened/).fill('Automation test, not submitted.');
  await expect(submit).toBeEnabled();

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(submit).toBeHidden();
});
