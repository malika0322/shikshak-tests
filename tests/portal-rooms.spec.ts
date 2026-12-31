import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('Room list', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/rooms');
    await expect(page.getByRole('heading', { name: 'Room list', exact: true }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('shows the saved lab room', async ({ page }) => {
    const row = page.getByRole('row', { name: /Lab/ });
    await expect(row).toContainText('30');
    await expect(row).toContainText('Active');
  });

  test('new room form has correct defaults', async ({ page }) => {
    await expect(page.locator('select').first().locator('option:checked'))
      .toHaveText('Classroom');
    const teachers = page.getByText('Teachers needed', { exact: true })
      .locator('xpath=following::input[1]');
    await expect(teachers).toHaveValue('2');
  });
});
