import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

test('generate a lesson plan', async ({ page }) => {
  test.setTimeout(180_000);

  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
    await expect(skip).toBeHidden({ timeout: 10_000 });
  });

  await page.goto('/app/lesson-plan');
  await expect(page.getByRole('heading', { name: 'Lesson Plan', exact: true }))
    .toBeVisible({ timeout: 30_000 });

  // Step 1
  await page.getByLabel('Institute name').fill('Independent Educator');
  await page.getByLabel(/^Grade/).click();
  await page.getByRole('option', { name: 'Grade 7', exact: true }).click();
  await page.getByLabel(/^Subject/).click();
  await page.getByRole('option', { name: 'Mathematics', exact: true }).click();
  await page.getByLabel(/^Chapter/).click();
  await page.getByRole('option').first().click();
  await page.getByPlaceholder(/Definition & Types/).fill('Introduction');

  // Step 2
  await page.getByRole('radio', { name: /Standard CDC/ }).check();
  await page.getByPlaceholder(/concave mirror/).fill('Chart paper');
  await page.getByRole('radio', { name: 'English', exact: true }).check();

  const generate = page.getByRole('button', { name: 'Generate Lesson Plan' });
  await expect(generate).toBeEnabled();
  if (process.env.GENERATE === 'yes') {
    await generate.click(); // 5 credits
    await page.waitForTimeout(60_000);
  }
});
