import { test, expect } from '@playwright/test';
import { paid, balance, generate } from './helpers';


test('PRO-REMEDIAL-002 costs 5 credits and PRO-REMEDIAL-004 English plan without teacher name', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  const before = await balance(page, 'remedial-plan');
  await page.getByRole('textbox', { name: 'What is the lesson about?' }).fill('Fruits');
  await expect(page.getByRole('radio', { name: 'English', exact: true })).toBeChecked();
  await generate(page, 'Generate Remedial Support Plan');
  await expect(page.locator('main')).toContainText('Subject Teacher');
  await expect(page.locator('main')).not.toContainText('विषय शिक्षक');
  expect(await balance(page, 'remedial-plan')).toBe(before - 5);
});

test('PRO-REMEDIAL-003 Free account sees it locked', async ({ browser }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const page = await context.newPage();
  await page.goto('/app/remedial-plan');
  await expect(page.getByText(/upgrade|locked|soon/i).first()).toBeVisible(); // VERIFY
  await expect(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
  await context.close();
});

test.fixme('PRO-REMEDIAL-005 Remedial Plan: roll-number diagnostics decide who is in the plan', async () => {});

test.fixme('PRO-REMEDIAL-006 Remedial Plan: every drill answer is correct', async () => {});

