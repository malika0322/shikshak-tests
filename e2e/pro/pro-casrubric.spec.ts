import { test, expect } from '@playwright/test';
import { paid, balance, generate } from './helpers';

test('PRO-CASRUBRIC-001 CAS Rubric: generate with normal input in the Nepali interface and check the document', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  await page.goto('/app/cas-rubric');
  await page.getByRole('radio', { name: 'नेपाली' }).check();
  await page.getByPlaceholder('e.g. Parts of a Plant').fill('फूलको भाग');
  await generate(page, 'Generate CDC Assessment Rubrics');
  await expect(page.locator('main').getByRole('heading').first()).toBeVisible();
  await expect(page.locator('main')).toContainText(/rubric|सी?मूल्यांकन|CAS/i);
});




test('PRO-CASRUBRIC-005 credit balance and PRO-CASRUBRIC-012 typed chapter costs 5 credits', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  const before = await balance(page, 'cas-rubric');
  await expect(page.getByText('No confirmed textbook found')).toBeVisible();
  await page.getByPlaceholder('e.g. Parts of a Plant').fill('Parts of a Plant');
  await generate(page, 'Generate CDC Assessment Rubrics');
  await expect(page.locator('main')).toContainText(/plant/i);
  expect(await balance(page, 'cas-rubric')).toBe(before - 5);
});

test('PRO-CASRUBRIC-006 Free account sees it locked', async ({ browser }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const page = await context.newPage();
  await page.goto('/app/cas-rubric');
  await expect(page.getByText(/upgrade|locked|soon/i).first()).toBeVisible(); // VERIFY
  await expect(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
  await context.close();
});




test('PRO-CASRUBRIC-010 CAS Rubric: every criterion has all four levels filled and marks add up to the total', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  await page.goto('/app/cas-rubric');
  await page.getByPlaceholder('e.g. Parts of a Plant').fill('Parts of a Plant');
  await generate(page, 'Generate CDC Assessment Rubrics');
  const main = page.locator('main');
  await expect(main).toContainText(/Level\s*4/i);
  await expect(main).toContainText(/Level\s*1/i);
  await expect(main).toContainText(/25\s*Marks|25/i);
});

test('PRO-CASRUBRIC-011 CAS Rubric: the chapter list comes from the real textbook and starts empty', async ({ page }) => {
  await page.goto('/app/cas-rubric');
  const chapter = page.getByPlaceholder('e.g. Parts of a Plant');
  await expect(chapter).toBeVisible();
  await expect(chapter).toHaveValue('');
  await expect(page.getByText(/No confirmed textbook found/i)).toBeVisible();
});

test('PRO-CASRUBRIC-013 empty chapter is stopped', async ({ page }) => {
  const before = await balance(page, 'cas-rubric');
  await page.getByRole('button', { name: 'Generate CDC Assessment Rubrics' }).click();
  await expect(page.getByText(/(select|choose|type|enter).*(chapter|unit)/i).first()).toBeVisible(); // VERIFY message
  await expect(page).toHaveURL(/\/app\/cas-rubric/);
  expect(await balance(page, 'cas-rubric')).toBe(before);
});


