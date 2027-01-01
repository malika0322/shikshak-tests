import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

// Every test here spends real credits (about 125 in total)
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

test('PRO-TERMBUNDLE-001 and 005 four documents and one zip, 30 credits', async ({ page }, info) => {
  const before = await balance(page);
  await page.goto('/app/term-bundle');
  await page.getByPlaceholder('e.g. Parts of a Plant').fill('Parts of a Plant');
  await page.getByRole('button', { name: 'Make the Term Bundle' }).click();
  const open = page.locator('main').getByRole('link', { name: /^open/i }); // VERIFY
  await expect(open).toHaveCount(4, { timeout: 360_000 });
  expect(await balance(page)).toBe(before - 30);
  await page.goBack();
  const waiting = page.waitForEvent('download');
  await page.getByText(/download all/i).first().click(); // VERIFY
  const path = info.outputPath('bundle.zip');
  await (await waiting).saveAs(path);
  const names = Object.keys((await JSZip.loadAsync(await readFile(path))).files).sort();
  expect(names).toHaveLength(4);
  ['01_', '02_', '03_', '04_'].forEach((prefix, i) => expect(names[i]).toContain(prefix));
});

test('PRO-ANNUALPLAN-003 real chapters in book order', async ({ page }) => {
  await page.goto('/app/chapter-plan'); // same book: read its chapter titles
  const boxes = page.getByRole('group', { name: 'Chapters to Include' }).getByRole('checkbox');
  await expect(boxes.first()).toBeVisible();
  const titles = await boxes.evaluateAll((els) =>
    els.map((el) => (el.getAttribute('aria-label') || (el as HTMLInputElement).labels?.[0]?.textContent || '')
      .replace(/^Chapter \d+:\s*/, '').trim()));
  expect(titles.filter(Boolean).length).toBeGreaterThan(1);
  await page.goto('/app/annual-plan');
  await openDocument(page, 'Generate Annual Work Plan');
  await expect(page.locator('main')).toContainText(titles[0]);
  const text = await page.locator('main').innerText();
  const found = titles.map((title) => text.indexOf(title));
  expect(titles.filter((_, i) => found[i] < 0), 'missing chapters').toEqual([]);
  expect(found, 'chapters out of order').toEqual([...found].sort((a, b) => a - b));
});

for (const { id, option, guide, cost } of [
  { id: 'PRO-QPSETS-001', option: /^2 Sets/, guide: false, cost: 20 },
  { id: 'PRO-QPSETS-002', option: /^3 Sets/, guide: true, cost: 30 },
]) {
  test(`${id} question paper sets cost ${cost}`, async ({ page }) => {
    const before = await balance(page);
    await page.goto('/app/question-paper');
    await page.getByRole('button', { name: /Number of Question Paper Sets/ }).click();
    await page.getByRole('option', { name: option }).click();
        const answerGuide = page.locator('#includeAnswerGuideCheckbox');
    if ((await answerGuide.isChecked()) !== guide) await answerGuide.dispatchEvent('click');
    await expect(answerGuide).toBeChecked({ checked: guide });
    await openDocument(page, 'Generate Question Paper');
    await expect(page.locator('main')).toContainText(/set b/i, { timeout: 360_000 });
    expect(await balance(page)).toBe(before - cost);
  });
}

test('PRO-GRADELEDGER-001 and 013 new ledger, 25 credits, empty second terminal', async ({ page }) => {
  const before = await balance(page);
  await page.goto('/app/grade-ledger');
  await page.getByRole('textbox', { name: 'Section (optional)' }).fill(`T${Date.now() % 10000}`);
  await page.getByRole('button', { name: /^Start year ledger/ }).click();
  await expect(page).toHaveURL(/\/app\/grade-ledger\/[\w-]{20,}/, { timeout: 120_000 });
  const url = page.url();
  for (const name of ['First terminal', 'Second terminal', 'Final', 'Year view'])
    await expect(page.getByRole('tab', { name })).toBeVisible(); // VERIFY role
  await page.getByRole('tab', { name: 'Second terminal' }).click();
  const marks = await page.getByRole('tabpanel').locator('input[type="number"], input[inputmode="decimal"]')
    .evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value));
  expect(marks.length).toBeGreaterThan(0);
  expect(marks.filter(Boolean)).toEqual([]);
  expect(await balance(page)).toBe(before - 25);
  console.log('Ledger:', url);
});

test('PRO-REMEDIAL-005 only weak roll numbers are in the table', async ({ page }) => {
  await page.goto('/app/remedial-plan');
  await page.getByRole('textbox', { name: 'What is the lesson about?' }).fill('Fruits');
  await page.getByRole('textbox', { name: 'Connect Real Student Roll Data (Optional)' })
    .fill('Roll 4: 14/50 - cannot name fruits\nRoll 9: 18/50 - confuses colours\nRoll 1: 46/50');
  await openDocument(page, 'Generate Remedial Support Plan');
  const table = page.locator('main table').first();
  await expect(table).toContainText(/\b4\b/);
  await expect(table).toContainText(/\b9\b/);
  await expect(table).not.toContainText(/Roll\s*(No\.?\s*)?1\b/i); // check the table by eye too
});
