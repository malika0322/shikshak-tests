import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('Class routine', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app/routine');
    await expect(page.getByRole('heading', { name: 'Weekly Class Routine' }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('shows saved routines', async ({ page }) => {
    await expect(page.getByText('Class 10 B')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open' }).first()).toBeVisible();
  });

  test('new routine form has correct defaults (not built)', async ({ page }) => {
    const next = page.getByRole('button', { name: 'Continue to the routine' });
    await expect(next).toBeVisible();

    for (const name of ['Check the staff list', 'Check the room list']) {
      const check = page.getByRole('button', { name, exact: true });
      if (await check.isVisible()) {
        await check.click();
        await page.getByRole('button', { name: 'Yes, the list is current' }).click();
        await expect(check).toBeHidden();
      }
    }
    await next.click();

    await expect(page.getByRole('checkbox', { name: 'Friday is a half day' })).toBeChecked();
    await expect(page.getByRole('button', { name: /Build the routine/ })).toBeVisible();
  });
});
