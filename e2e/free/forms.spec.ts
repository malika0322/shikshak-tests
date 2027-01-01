import { test, expect, type Page } from '@playwright/test';

// Main account. No test here should generate anything.
async function balance(page: Page) {
  await page.goto('/credits/buy');
  const line = page.getByText(/You have [\d,]+ credits/).first();
  await expect(line).toBeVisible();
  return (await line.innerText()).match(/You have ([\d,]+)/)![1];
}

test('PRO-TERMBUNDLE-006 empty chapter is stopped', async ({ page }) => {
  const before = await balance(page);
  await page.goto('/app/term-bundle');
  await expect(page.getByPlaceholder('e.g. Parts of a Plant')).toHaveValue('');
  await page.getByRole('button', { name: 'Make the Term Bundle' }).click();
  await page.waitForTimeout(3_000);
  await expect(page).toHaveURL(/\/app\/term-bundle$/);
  expect(await balance(page)).toBe(before);
});

test('PRO-TERMBUNDLE-007 no Weekly Routine is promised', async ({ page }) => {
  await page.goto('/app/term-bundle');
  await expect(page.getByRole('heading', { name: 'Term Bundle' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/weekly routine/i);
});

test('PRO-QPSETS-004 all four set choices are listed', async ({ page }) => {
  await page.goto('/app/question-paper');
  await page.getByRole('button', { name: /Number of Question Paper Sets/ }).click();
  const options = page.getByRole('option'); // VERIFY
  await expect(options).toHaveCount(4);
  console.log(await options.allInnerTexts()); // check by eye which ones are locked
});

test('PRO-REMARKS-008 (button part) no records means no writing', async ({ page }) => {
  await page.goto('/app/report-remarks');
  await page.getByRole('button', { name: 'Make roll numbers 1 to N' }).click();
  await expect(page.getByRole('button', { name: /^Write remarks/ })).toBeDisabled();
});

test('PRO-GRADELEDGER-016 (list part) no delete for saved ledgers', async ({ page }) => {
  await page.goto('/app/grade-ledger');
  const saved = page.getByRole('region', { name: 'Your saved ledgers' });
  await expect(saved).toBeVisible();
  await expect(saved.getByRole('button', { name: /delete|remove/i })).toHaveCount(0);
  await expect(saved).toContainText(/cannot be deleted/i);
});
