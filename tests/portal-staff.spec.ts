import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('Staff list', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/staff');
    await expect(page.getByRole('heading', { name: 'Staff list', exact: true }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('cannot invite a person without an email', async ({ page }) => {
    const row = page.getByRole('row', { name: /asha oli/ });
    await expect(row.getByRole('button', { name: 'Invite' })).toBeDisabled();
  });

  test('flags a person with missing subjects', async ({ page }) => {
    const row = page.getByRole('row', { name: /Malikaaa/ });
    await expect(row).toContainText('Subjects missing');
    await expect(row.getByRole('button', { name: 'Add subjects' })).toBeVisible();
  });

  test('fills the short code from initials (not saved)', async ({ page }) => {
    const field = (label: string) =>
      page.getByText(label, { exact: true }).last().locator('xpath=following::input[1]');
    await field('Name').pressSequentially('Test Person');
    await expect(field('Short code')).toHaveValue('TP');
  });
});
