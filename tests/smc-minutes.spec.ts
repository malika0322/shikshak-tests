import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('SMC meeting minutes', async ({ page }) => {
  test.setTimeout(240_000);
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/smc-minutes');
  await expect(page.getByRole('heading', { name: 'Meeting Minutes', exact: true }))
    .toBeVisible({ timeout: 30_000 });

  const field = (label: string) =>
    page.getByText(label, { exact: true }).locator('xpath=following::input[1]');

  await field('Meeting number (optional)').fill('1');
  await field('Meeting date, BS (optional)').fill('2083/09/15');
  await field('Venue (optional)').fill('College hall');
  await field('Chairperson name').fill('Test Chairperson');
  await field('Member-secretary name').fill('Test Secretary');

  await page.getByPlaceholder('Agenda item').fill('Annual sports week');
  await page.getByPlaceholder('What was discussed (optional)').fill('Dates and budget.');
  await page.getByPlaceholder('What was decided (optional)').fill('Hold it in Magh.');

  const make = page.getByRole('button', { name: 'Make the minutes' });
  await expect(make).toBeEnabled();

  if (process.env.GENERATE === 'yes') {
    await make.click(); // 10 credits
    await page.waitForTimeout(30_000);
  }
  await page.waitForTimeout(5_000);
});
