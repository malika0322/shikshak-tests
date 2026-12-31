import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('academic calendar', async ({ page }) => {
  test.setTimeout(240_000);
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/academic-calendar');
  await expect(page.getByRole('heading', { name: /Annual Academic Calendar/ }))
    .toBeVisible({ timeout: 30_000 });

  // first input that comes after a label
  const field = (label: string | RegExp) =>
    page.getByText(label).first().locator('xpath=following::input[1]');

  await field(/^Academic Year/).fill('2083');
  await field(/^Target Teaching Days/).fill('210');
  await field("Campus Chief's Name").fill('Test Campus Chief');
  await page.getByRole('radio', { name: 'English', exact: true }).check();

  const generate = page.getByRole('button', { name: 'Generate Annual Calendar' });
  await expect(generate).toBeEnabled();

  if (process.env.GENERATE === 'yes') {
    await generate.click(); // 50 credits
    await page.waitForTimeout(60_000); // watch the result
  }
  await page.waitForTimeout(5_000);
});
