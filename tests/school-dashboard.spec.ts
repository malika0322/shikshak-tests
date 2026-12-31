import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('principal generates SMC executive report', async ({ page }) => {
  test.setTimeout(120_000);

  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/school-dashboard');
  await expect(page.getByRole('heading', { name: 'School & SMC Executive Report Form' }))
    .toBeVisible({ timeout: 30_000 });

  await page.locator('select').selectOption({ label: 'Second Term Report' });
  await page.getByPlaceholder('e.g. Headteacher').fill('malika budhathoki');

  // the six boxes with "—", in screen order
  const boxes = page.getByPlaceholder('—');
  const values = ['10', '4', '6', '0.2', '65', '80'];
  for (let i = 0; i < values.length; i++) {
    await boxes.nth(i).fill(values[i]);
  }

  if (process.env.GENERATE === 'yes') {
    await page.getByRole('button', { name: 'Generate SMC Executive Report' }).click();
    await expect(page.getByText('malika budhathoki').first()).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(10_000);
  }
});