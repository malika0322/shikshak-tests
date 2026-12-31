import { test, expect } from '@playwright/test';

test('PRO-WORKSHEET-005 costs 5 credits', async ({ page }) => {
  const balance = async () => {
    await page.goto('/app/worksheet');
    const text = page.locator('main strong').filter({ hasText: /Credits/ });
    await expect(text).toHaveText(/\d/);
    return Number((await text.innerText()).replace(/\D/g, ''));
  };
  const before = await balance();
  await page.getByRole('button', { name: 'Generate Worksheet' }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 200_000 });
  expect(await balance()).toBe(before - 5);
});

test('PRO-WORKSHEET-006 Free account sees it locked', async ({ browser }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const page = await context.newPage();
  await page.goto('/app/worksheet');
  await expect(page.getByText(/upgrade|locked|soon/i).first()).toBeVisible(); // VERIFY
  await expect(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
  await context.close();
});


test.fixme('PRO-WORKSHEET-009 Worksheet: questions match the chosen chapter of a converted textbook', async () => {});

test.fixme('PRO-WORKSHEET-010 Worksheet: a book with no converted pages still generates without any error', async () => {});

test.fixme('PRO-WORKSHEET-011 Worksheet: a teacher with no matching book types their own unit and no chapter list is invented', async () => {});


test.fixme('PRO-WORKSHEET-013 All-in-one Teaching Kit: the worksheet part still works (regression)', async () => {});




