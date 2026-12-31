import { test, expect } from '@playwright/test';

test('PRO-WORKSHEET-002 English has no Devanagari', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('/app/worksheet');

  const english = page.getByRole('group', { name: 'Language' })
    .getByRole('radio', { name: 'English', exact: true });
  await expect(english).toBeChecked();

  await page.getByRole('button', { name: 'Generate Worksheet' }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 200_000 });
  console.log('Document link:', page.url());

  await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 30_000 });
  const lines = (await page.locator('body').innerText()).split('\n');
  const nepali = lines.filter((line) => /[\u0900-\u097F]/.test(line));
  await page.screenshot({ path: 'worksheet-002.png', fullPage: true });
  expect(nepali, 'Lines with Devanagari').toEqual([]);
});