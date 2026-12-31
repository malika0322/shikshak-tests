import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('Faculties', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/faculties');
    await expect(page.getByRole('heading', { name: 'Faculties and departments' }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('Add is enabled only after typing a name', async ({ page }) => {
    const add = page.getByRole('button', { name: 'Add', exact: true });
    await expect(add).toBeDisabled();
    await page.getByPlaceholder('e.g. Faculty of Management').fill('Test Faculty');
    await expect(add).toBeEnabled(); // not clicked, so nothing is saved
  });

  test('lists teachers under Who belongs where', async ({ page }) => {
    await expect(page.getByText('Who belongs where')).toBeVisible();
    await expect(page.getByText('asha oli', { exact: true })).toBeVisible();
  });
});
