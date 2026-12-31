import { test, expect } from '@playwright/test';
import { paid, balance, generate } from './helpers';

test('PRO-CHAPTERPLAN-001 Free account sees it locked', async ({ browser }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const page = await context.newPage();
  await page.goto('/app/chapter-plan');
  await expect(page.getByText(/upgrade|locked|soon/i).first()).toBeVisible(); // VERIFY
  await expect(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
  await context.close();
});

test('PRO-CHAPTERPLAN-002 costs 15 credits', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  const before = await balance(page, 'chapter-plan');
  await generate(page, 'Generate Chapter Plan');
  expect(await balance(page, 'chapter-plan')).toBe(before - 15);
});

test.fixme('PRO-CHAPTERPLAN-003 Chapter Plan: period topics follow the real chapter of a converted book', async () => {});

test.fixme('PRO-CHAPTERPLAN-004 Chapter Plan: an unconverted book or a typed chapter still works and invents no section titles', async () => {});


