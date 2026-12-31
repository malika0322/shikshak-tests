import { test, expect } from '@playwright/test';
import { paid, balance, generate } from './helpers';

test('PRO-ANNUALPLAN-001 costs 25 credits', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  const before = await balance(page, 'annual-plan');
  await generate(page, 'Generate Annual Work Plan');
  expect(await balance(page, 'annual-plan')).toBe(before - 25);
});

test('PRO-ANNUALPLAN-002 Free account sees it locked', async ({ browser }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const page = await context.newPage();
  await page.goto('/app/annual-plan');
  await expect(page.getByText(/upgrade|locked|soon/i).first()).toBeVisible(); // VERIFY
  await expect(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
  await context.close();
});

test.fixme('PRO-ANNUALPLAN-003 Annual Plan: every chapter is a real chapter of the chosen book, in the book\'s own words', async () => {});

test.fixme('PRO-ANNUALPLAN-004 Annual Plan: no textbook gives a clear refusal and costs nothing', async () => {});

test.fixme('PRO-ANNUALPLAN-005 Annual Plan: Word file with one table per term', async () => {});

test.fixme('PRO-ANNUALPLAN-006 Annual Plan: months and exam or holiday dates are checked by a person', async () => {});

test.fixme('PRO-ANNUALPLAN-007 Annual Plan: a teacher with a book not in the catalog types 8 units and gets exactly those 8', async () => {});

test.fixme('PRO-ANNUALPLAN-008 Annual Plan: a bad typed list is refused before any charge', async () => {});
