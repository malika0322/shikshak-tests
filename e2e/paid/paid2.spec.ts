import { test, expect, type Page } from '@playwright/test';

// Every test here spends real credits (about 75 in total)
test.skip(process.env.RUN_PAID !== 'yes', 'Set RUN_PAID=yes');
test.setTimeout(420_000);

async function balance(page: Page) {
  await page.goto('/credits/buy');
  const line = page.getByText(/You have [\d,]+ credits/).first();
  await expect(line).toBeVisible();
  return Number((await line.innerText()).match(/You have ([\d,]+)/)![1].replace(/,/g, ''));
}
async function openDocument(page: Page, button: string | RegExp) {
  await page.getByRole('button', { name: button }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 360_000 });
  await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 360_000 });
  console.log('Document:', page.url());
}

test('PRO-CHAPTERPLAN-003 topics follow the book chapter', async ({ page }) => {
  await page.goto('/app/chapter-plan');
  await expect(page.getByRole('checkbox', { name: /^Chapter 1: Job interview/ })).toBeChecked();
  await openDocument(page, 'Generate Chapter Plan');
  await expect(page.locator('main')).toContainText(/job interview/i);
  await expect(page.locator('main')).toContainText(/introducing/i);
  // MANUAL: compare sub-topics with the textbook
});

test('PRO-EDGE-006 very long topic and school name', async ({ page }) => {
  const before = await balance(page);
  await page.goto('/app/worksheet');
  const skipTutorial = page.getByRole('button', { name: /skip tutorial/i }).first();
  await skipTutorial.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => undefined);
  if (await skipTutorial.isVisible().catch(() => false)) await skipTutorial.click();
  await page.getByRole('textbox', { name: 'Institute Name' }).fill('Shree Long Name Testing Secondary School '.repeat(4));
  await page.getByRole('textbox', { name: 'Topic / Chapter (Optional)' }).fill('photosynthesis '.repeat(20));
  await page.getByRole('button', { name: 'Generate Worksheet' }).click();
  const made = await page.waitForURL(/\/g\//, { timeout: 240_000 }).then(() => true, () => false);
  if (made) {
    await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 360_000 });
    await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  } else {
    await expect(page.getByText(/too long|characters|shorter/i).first()).toBeVisible();
    expect(await balance(page)).toBe(before);
  }
});

test('PRO-EDGE-015 annual plan with only 50 periods', async ({ page }) => {
  await page.goto('/app/annual-plan');
  await page.getByRole('spinbutton', { name: 'Total Teaching Periods' }).fill('50');
  await openDocument(page, 'Generate Annual Work Plan');
  await expect(page.locator('main table').first()).toBeVisible();
  const cells = (await page.locator('main td').allInnerTexts()).map((cell) => cell.trim());
  expect(cells.filter((cell) => cell === '0' || cell === '\u0966'), 'cells showing zero').toEqual([]);
});

test('PRO-EDGE-016 reloading a Term Bundle does not charge twice', async ({ page }) => {
  const before = await balance(page);
  await page.goto('/app/term-bundle');
  await page.getByPlaceholder('e.g. Parts of a Plant').fill('Parts of a Plant');
  await page.getByRole('button', { name: 'Make the Term Bundle' }).click();
  await page.waitForTimeout(5_000);
  for (let i = 0; i < 3; i++) {
    await page.reload();
    await page.waitForTimeout(3_000);
  }
  await page.waitForTimeout(240_000); // let it finish
  expect(await balance(page)).toBe(before - 30);
  // MANUAL: check that only one new bundle is listed
});
