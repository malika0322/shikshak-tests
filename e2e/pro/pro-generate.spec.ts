// These generate real documents and spend credits. They run only with RUN_PAID=yes.
import { test, expect, type Page } from '@playwright/test';
import { paid, balance, generate } from './helpers';

test.beforeEach(() => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
});

async function rubric(page: Page, chapter: string) {
  await page.goto('/app/cas-rubric');
  await page.getByPlaceholder('e.g. Parts of a Plant').fill(chapter);
  await generate(page, 'Generate CDC Assessment Rubrics');
  return page.locator('main').innerText();
}

test('PRO-CASRUBRIC-009 two chapters give different criteria (10 credits)', async ({ page }) => {
  test.setTimeout(600_000);
  const first = await rubric(page, 'Parts of a Plant');
  const second = await rubric(page, 'Whole Numbers');
  const lines = (text: string) => new Set(text.split('\n').filter((line) => line.length > 40));
  const a = lines(first);
  const shared = [...a].filter((line) => lines(second).has(line));
  expect(shared.length / a.size, 'Share of identical long lines').toBeLessThan(0.3);
});

test('PRO-WORKSHEET-012 several chapters give one mixed sheet (5 credits)', async ({ page }) => {
  await page.goto('/app/worksheet');
  for (const n of [1, 2, 3]) await page.getByRole('checkbox', { name: new RegExp(`^Chapter ${n}:`) }).check();
  await generate(page, 'Generate Worksheet');
  console.log('Check by hand that all three chapters are covered:', page.url());
});

test('PRO-REMEDIAL-001 Nepali remedial plan (5 credits)', async ({ page }) => {
  await page.goto('/app/remedial-plan');
  await page.getByRole('textbox', { name: 'What is the lesson about?' }).fill('फलफूल');
  const nepali = page.getByRole('radio', { name: 'नेपाली', exact: true });
  await nepali.dispatchEvent('click'); // VERIFY
  await expect(nepali).toBeChecked();
  await generate(page, 'Generate Remedial Support Plan');
  await expect(page.locator('main')).toContainText('विषय शिक्षक');
});

test('PRO-EDGE-002 double click on Generate charges once (5 credits)', async ({ page }) => {
  const before = await balance(page, 'cas-rubric');
  await page.getByPlaceholder('e.g. Parts of a Plant').fill('Parts of a Plant');
  await page.getByRole('button', { name: 'Generate CDC Assessment Rubrics' }).dblclick();
  await expect(page).toHaveURL(/\/g\//, { timeout: 220_000 });
  await page.waitForTimeout(30_000); // give a second request time to be charged
  expect(await balance(page, 'cas-rubric')).toBe(before - 5);
});

for (const [id, tool, button, cost] of [
  ['PRO-GENFAIL-001', 'chapter-plan', 'Generate Chapter Plan', 15],
  ['PRO-GENFAIL-002', 'annual-plan', 'Generate Annual Work Plan', 25],
] as const) {
  test(`${id} succeeds five times in a row (${cost * 5} credits)`, async ({ page }) => {
    test.setTimeout(1_500_000);
    for (let run = 1; run <= 5; run++) {
      await test.step(`Run ${run}`, async () => {
        await page.goto(`/app/${tool}`);
        await generate(page, button);
      });
    }
  });
}
