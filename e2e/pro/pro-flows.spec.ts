// Language, interruption and access cases. Lines marked VERIFY are not yet confirmed on staging.
import { test, expect, type Page } from '@playwright/test';
import { paid, balance, generate } from './helpers';

const spends = () => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(400_000);
};

// ---- Document language against interface language ----
const forms: Record<string, (page: Page) => Promise<void>> = {
  'chapter-plan': async () => {},
  'annual-plan': async () => {},
  'cas-rubric': async (page) => page.getByPlaceholder('e.g. Parts of a Plant').fill('Parts of a Plant'),
  worksheet: async () => {},
  'remedial-plan': async (page) => page.getByRole('textbox', { name: 'What is the lesson about?' }).fill('Fruits'),
  'report-remarks': async (page) => {
    const inputs = page.locator('main input:not([type="radio"]):not([type="checkbox"])');
    if (await inputs.count()) await inputs.first().fill('1');
    const textareas = page.locator('main textarea');
    if (await textareas.count()) await textareas.first().fill('Needs support with fractions');
  },
};

const docLang = [
  ['001', 'chapter-plan', 'English', 15], ['002', 'chapter-plan', 'नेपाली', 15],
  ['003', 'annual-plan', 'English', 25], ['004', 'annual-plan', 'नेपाली', 25],
  ['005', 'cas-rubric', 'English', 5], ['006', 'cas-rubric', 'नेपाली', 5],
  ['007', 'report-remarks', 'English', 5], ['008', 'report-remarks', 'नेपाली', 5],
  ['009', 'worksheet', 'English', 5], ['010', 'worksheet', 'नेपाली', 5],
  ['011', 'remedial-plan', 'English', 5], ['012', 'remedial-plan', 'नेपाली', 5],
] as const;

for (const [n, tool, language, cost] of docLang) {
  test(`PRO-DOCLANG-${n} ${tool} in ${language} (${cost} credits)`, async ({ page }) => {
    spends();
    const nepaliDoc = language === 'नेपाली';
    await page.goto(`/app/${tool}`);
    await forms[tool](page);
    const radio = page.getByRole('radio', { name: language, exact: true });
    await radio.check();
    await expect(radio).toBeChecked();

    // Interface is the opposite of the document. It starts in English.
    const toNepali = page.getByText('ने', { exact: true }).first(); // the switch in the top bar
    if (!nepaliDoc) await toNepali.click({ timeout: 10_000 });

    try {
      await page.locator('main button[type="submit"]').last().click(); // VERIFY
      await expect(page).toHaveURL(/\/g\//, { timeout: 300_000 });
      console.log(`DOCLANG-${n}: ${page.url()}`);
      await expect(page.locator('main [role="status"]')).toBeHidden({ timeout: 300_000 });
      const documentText = page.locator('main article').first();
      await expect(documentText).toBeVisible({ timeout: 300_000 });
      const text = (await documentText.innerText()).split('\n').map((t) => t.trim()).filter(Boolean);
      const wrong = text.filter((t) =>
        nepaliDoc ? /[A-Za-z]{3,}/.test(t) && !/[\u0900-\u097F]/.test(t) && !/independent educator|texas/i.test(t)
          : /[\u0900-\u097F]/.test(t));
      expect(wrong, 'Headings in the other language').toEqual([]);
    } finally {
      if (!nepaliDoc) {
        // Put the interface back to English so later tests still work
        await page.getByText(/^(EN|En|अं)$/).first().click({ timeout: 10_000 }) // VERIFY
          .catch(() => console.log('Switch the interface back to English by hand'));
      }
    }
  });
}

// ---- Chapter plan totals ----
test('PRO-CHAPTERPLAN-005 total periods equals table rows', async ({ page }) => {
  test.skip(!process.env.DOC_CHAPTERPLAN, 'Add DOC_CHAPTERPLAN to .env');
  await page.goto(process.env.DOC_CHAPTERPLAN!);
  const main = page.locator('main');
  await expect(main).toContainText(/total periods/i);
  const total = Number((await main.innerText()).match(/total periods\D{0,10}(\d+)/i)?.[1]);
  const table = main.locator('table').filter({ hasText: /period/i }).first(); // VERIFY which table
  expect(await table.locator('tbody tr').count()).toBe(total);
});

// ---- Interruptions and bad input ----
const lesson = (page: Page) => page.getByRole('textbox', { name: 'What is the lesson about?' });

test('PRO-EDGE-003 cancel returns the credits (25 at risk)', async ({ page }) => {
  spends();
  const before = await balance(page, 'annual-plan');
  await page.getByRole('button', { name: 'Generate Annual Work Plan' }).click();
  await page.getByRole('button', { name: /cancel|रद्द/i }).click({ timeout: 60_000 }); // VERIFY
  await expect.poll(() => balance(page, 'annual-plan'), { timeout: 90_000 }).toBe(before);
});

test('PRO-EDGE-004 closing the tab still charges once (15 credits)', async ({ context }) => {
  spends();
  const first = await context.newPage();
  const before = await balance(first, 'chapter-plan');
  await first.getByRole('button', { name: 'Generate Chapter Plan' }).click();
  await first.waitForTimeout(3_000);
  await first.close();
  const second = await context.newPage();
  await second.waitForTimeout(120_000);
  expect(await balance(second, 'chapter-plan'), 'Charged once, or refunded if it failed').toBe(before - 15);
  await second.goto('/my');
  console.log('Check by hand that the new Chapter Plan is in My Documents');
});

test('PRO-EDGE-005 Back and Forward do not charge again (5 credits)', async ({ page }) => {
  spends();
  const before = await balance(page, 'worksheet');
  await generate(page, 'Generate Worksheet');
  const result = page.url();
  await page.goBack();
  await page.waitForTimeout(3_000);
  await page.goForward();
  await expect(page).toHaveURL(result);
  await page.waitForTimeout(10_000);
  expect(await balance(page, 'worksheet')).toBe(before - 5);
});

test('PRO-EDGE-007 script text does not run (5 credits)', async ({ page }) => {
  spends();
  let ran = false;
  page.on('dialog', async (dialog) => { ran = true; await dialog.dismiss(); });
  await page.goto('/app/remedial-plan');
  await lesson(page).fill('<script>alert(1)</script>');
  await generate(page, 'Generate Remedial Support Plan');
  await page.waitForTimeout(5_000);
  expect(ran, 'Script ran').toBe(false);
  console.log('Also open the Word file of', page.url());
});

test('PRO-EDGE-009 spaces only are refused with no charge', async ({ page }) => {
  spends(); // if the site wrongly accepts it, 5 credits are used
  const before = await balance(page, 'remedial-plan');
  await lesson(page).fill('     ');
  await page.getByRole('button', { name: 'Generate Remedial Support Plan' }).click();
  await page.waitForTimeout(8_000);
  await expect(page).toHaveURL(/\/app\/remedial-plan/);
  expect(await balance(page, 'remedial-plan')).toBe(before);
});

test('PRO-EDGE-010 network drop while waiting (5 credits)', async ({ page, context }) => {
  spends();
  await page.goto('/app/worksheet');
  await page.getByRole('button', { name: 'Generate Worksheet' }).click();
  await page.waitForTimeout(3_000);
  await context.setOffline(true);
  await page.waitForTimeout(30_000);
  await page.screenshot({ path: test.info().outputPath('offline.png') });
  await context.setOffline(false);
  const cancel = page.getByRole('button', { name: /cancel|रद्द/i });
  await expect.poll(async () => /\/g\//.test(page.url()) || (await cancel.isVisible()), { timeout: 200_000 }).toBe(true);
});

// ---- Access ----
test('PRO-RELEASE-001 Pro tools are reachable from the menu', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByText('AI Tools', { exact: true }).first().click(); // VERIFY
  for (const tool of ['worksheet', 'report-remarks', 'cas-rubric', 'grade-ledger', 'chapter-plan', 'annual-plan', 'term-bundle', 'remedial-plan']) {
    await expect.soft(page.locator(`a[href*="/app/${tool}"]`).first(), tool).toBeAttached();
  }
});

test('PRO-GRADELEDGER-002 Free account cannot post to the route', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const response = await context.request.post(`${baseURL}/api/generate/grade-ledger`, { data: {} }); // VERIFY body
  expect(response.status()).toBe(403);
  expect(await response.text()).toContain('FEATURE_LOCKED');
  await context.close();
});
