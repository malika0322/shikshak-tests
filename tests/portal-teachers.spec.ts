import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('Teachers', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/teachers');
    await expect(page.getByRole('heading', { name: /Teachers$/ }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('shows seat summary and teacher list', async ({ page }) => {
    for (const text of ['Seats in use', 'Seats free', 'Invitations out', 'Faculty Seats & Quotas']) {
      await expect(page.getByText(text).first()).toBeVisible();
    }
    await expect(page.getByRole('row', { name: /nksmdr342@gmail\.com/ })).toContainText(/active/i);
    await expect(page.getByRole('row', { name: /nksndr342@gmail\.com/ })).toContainText(/invited/i);
  });

  test('invite box accepts text (nothing is sent)', async ({ page }) => {
    const box = page.getByPlaceholder(/name@example\.com/);
    await box.fill('someone@example.com');
    await expect(box).toHaveValue('someone@example.com');
    await expect(page.getByRole('button', { name: 'Send invitations' })).toBeVisible();
  });
});
