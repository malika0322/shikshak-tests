import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

const DOC = process.env.DOC_URL;
const noSideScroll = () => document.documentElement.scrollWidth <= window.innerWidth;

test('STG-PAY-001 top-up packs, no retired packs', async ({ page }) => {
  await page.goto('/credits/buy');
  const main = page.locator('main');
  for (const price of ['Rs 150', 'Rs 400', 'Rs 600']) {
    await expect(main).toContainText(price);
  }
  await expect(main).not.toContainText(/starter|ultra|pack-pro/i);
});

test('STG-PAY-005 (UI part) unverified Free teacher cannot reach checkout', async ({ browser }) => {
  const context = await browser.newContext({ storageState: '.auth/free.json' });
  const page = await context.newPage();
  await page.goto('/credits/checkout?pack=topup-ind-100');
  await expect(page).toHaveURL(/verif|kyc|identity/i); // VERIFY: needs an unverified account
  await context.close();
});

test('STG-KYC-004 (page part) non-admin cannot see admin queues', async ({ page }) => {
  await page.goto('/admin');
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/teacher verification|view scans/i)).toHaveCount(0);
});

test('STG-TLM-002 (auth part) video API rejects signed-out calls', async ({ playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const response = await anonymous.post('/api/media/youtube-guide', { maxRedirects: 0 });
  expect([401, 403, 405]).toContain(response.status());
  await anonymous.dispose();
});

for (const path of ['/help/docs/educator-guide', '/blog/cdc-curriculum-2081-guide']) {
  test(`STG-UX-001 ${path} switches to Nepali`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await page.getByRole('button', { name: /नेपाली/ }).first().click(); // VERIFY: may be a link
    await expect(page.locator('main')).toContainText(/[\u0900-\u097F]{3}/);
  });
}

test('STG-UX-002 (icon part) apple-touch-icon is 180x180', async ({ request }) => {
  const response = await request.get('/apple-touch-icon.png');
  expect(response.ok()).toBe(true);
  const png = await response.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
});

test('STG-PROF-008 (layout part) settings fits 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/settings');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(noSideScroll)).toBe(true);
});

test('STG-DFT-002 (Remedial part) draft survives a reload', async ({ page }) => {
  await page.goto('/app/remedial-plan');
  const topic = page.getByRole('textbox', { name: 'What is the lesson about?' });
  await topic.fill('Draft check fruits');
  await page.waitForTimeout(3_000); // time to save the draft
  await page.reload();
  await expect(topic).toHaveValue('Draft check fruits');
});

test('STG-EXP-004 print is white in dark mode', async ({ page }) => {
  test.skip(!DOC, 'Set DOC_URL');
  await page.emulateMedia({ colorScheme: 'dark', media: 'print' });
  await page.goto(DOC!);
  await expect(page.getByRole('button', { name: /download/i }).first()).toBeVisible();
  await expect(page.locator('main')).toBeVisible();
  const colour = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']).toContain(colour);
});

test('STG-EXP-007 (one document) Word has no tiny text', async ({ page }, info) => {
  test.skip(!DOC, 'Set DOC_URL');
  await page.goto(DOC!);
  await page.getByLabel('Download options').click();
  const waiting = page.waitForEvent('download');
  await page.getByText(/word|docx/i).first().click();
  const path = info.outputPath('document.docx');
  await (await waiting).saveAs(path);
  const zip = await JSZip.loadAsync(await readFile(path));
  const xml = await zip.file('word/document.xml')!.async('string');
  const sizes = [...xml.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1]) / 2);
  expect(sizes.filter((pt) => pt <= 8), 'font sizes of 8 pt or less').toEqual([]);
});
