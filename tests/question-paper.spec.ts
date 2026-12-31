import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

test('generate a question paper', async ({ page }) => {
  test.setTimeout(240_000);

  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/question-paper');
  await expect(page.getByRole('heading', { name: 'Question Paper Generator' }))
    .toBeVisible({ timeout: 30_000 });

  // Step 1
  await page.getByRole('textbox', { name: 'Institute Name' }).fill('Independent Educator');
  await page.getByRole('button', { name: 'Grade *' }).click();
  await page.getByRole('option', { name: 'Grade 7', exact: true }).click();
  await page.getByRole('button', { name: 'Subject *' }).click();
  await page.getByRole('option', { name: 'Mathematics', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Chapter *' }))
    .toContainText('Chapter 1: Set', { timeout: 30_000 });
  await page.getByPlaceholder(/specific test topics/).fill('Sets');

  // Step 2 and 3
  await expect(page.getByRole('radio', { name: /Chapter Class Test/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Answer Sheet Guide/ })).toBeChecked();
  await page.getByRole('radio', { name: 'English', exact: true }).check();

  if (process.env.GENERATE === 'yes') {
    await page.getByRole('button', { name: 'Generate Question Paper' }).click(); // 10 credits
    await expect(page.getByRole('heading', { name: 'Unit Test Examination', exact: true }))
      .toBeVisible({ timeout: 180_000 });
    await expect(page.getByRole('group', { name: 'Question paper actions' }))
      .toContainText('Download');
    await page.waitForTimeout(10_000);
  }
});