// Remaining STG cases. "(partial)" in a title means the test covers only part of the sheet row.
// Lines marked VERIFY are locators that have not been seen on the real page.
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import fs from 'node:fs';
import JSZip from 'jszip';

const paid = process.env.RUN_PAID === 'yes';
const DEVANAGARI = /[\u0900-\u097F]/;
test.use({ actionTimeout: 20_000 });

// ---------- helpers ----------
async function balance(page: Page) {
  await page.goto('/credits/buy');
  const line = page.getByText(/You have [\d,]+ credits/).first();
  await expect(line).toBeVisible();
  return Number((await line.innerText()).match(/You have ([\d,]+)/)![1].replace(/,/g, ''));
}

async function pick(page: Page, field: RegExp, option: string | RegExp) {
  await page.getByRole('button', { name: field }).or(page.getByLabel(field)).first().click(); // VERIFY per form
  await page.getByRole('option', { name: option }).first().click();
}

async function dismissOnboarding(page: Page) {
  const skip = page.getByRole('button', { name: /skip tutorial/i }).first();
  await skip.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => undefined);
  if (await skip.isVisible().catch(() => false)) await skip.click();
}

async function openDoc(page: Page, key: string) {
  const url = process.env[key];
  test.skip(!url, `Add ${key} to .env`);
  await page.goto(url!);
  await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 30_000 });
}

async function wordXml(page: Page, info: TestInfo) {
  await page.getByLabel('Download options').click();
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Word \(\.docx\)/ }).click();
  const confirm = page.getByRole('button', { name: 'Download', exact: true }).first();
  await confirm.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => undefined);
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  const path = info.outputPath('document.docx');
  await (await waiting).saveAs(path);
  const zip = await JSZip.loadAsync(fs.readFileSync(path));
  const parts = await Promise.all(zip.file(/^word\/(document|header\d*|footer\d*)\.xml$/).map((f) => f.async('string')));
  const xml = parts.join('');
  return { xml, text: xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '') };
}

const fits = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

// ---------- forms: no credits ----------
test('STG-SLD-001 (defaults part) formulas off for Social Studies, on for Mathematics', async ({ page }) => {
  // POSSIBLE BUG: the Social Studies subject option is missing from the Presentation Slides subject menu.
  await page.goto('/app/presentation-slides');
  await dismissOnboarding(page);
  const formulas = page.getByRole('checkbox', { name: /formula/i });
  await pick(page, /^(Grade|Class)/, 'Grade 8');
  await pick(page, /^Subject/, /social/i);
  await expect(formulas).not.toBeChecked();
  await pick(page, /^(Grade|Class)/, 'Grade 10');
  await pick(page, /^Subject/, /math/i);
  await expect(formulas).toBeChecked();
});

test('STG-HW-001 (cost part) daily student sheet toggle changes 10 cr to 5 cr', async ({ page }) => {
  await page.goto('/app/homework-planner');
  await dismissOnboarding(page);
  await page.getByRole('button', { name: /^Daily/i }).click();
  const sheet = page.getByRole('checkbox', { name: /student/i });          // VERIFY
  await expect(sheet).toBeChecked();
  await expect(page.locator('main')).toContainText(/10\s*(cr|credits)/i);
  await sheet.dispatchEvent('click');
  await expect(sheet).not.toBeChecked();
  await expect(page.locator('main')).toContainText(/\b5\s*(cr|credits)/i);
});

test('STG-QP-001 (counter part) three typed must-include questions', async ({ page }) => {
  await page.goto('/app/question-paper');
  await dismissOnboarding(page);
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Add Your Question' }).first().click();
  }
  await expect(page.locator('main')).toContainText(/3\s*\/\s*10/);
});

test('STG-QP-014 (form part) question paper form fits 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/app/question-paper');
  await expect(page.getByRole('heading', { name: 'Question Paper Generator' })).toBeVisible();
  await fits(page);
});

test('STG-PROF-008 (Enter part) Enter adds a subject without submitting', async ({ page }) => {
  // POSSIBLE BUG: Enter clears the BBA custom-subject textbox but the subject does not appear as selected.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/settings');
  const input = page.getByRole('textbox', { name: 'Not listed? Type a BBA subject' });
  await input.fill('ZZ Test Subject');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.getByText('ZZ Test Subject')).toBeVisible();
  await fits(page);
  // Not saved on purpose, so the profile is unchanged
});

test('STG-CUR-003 (links part) teaching kit shortcuts are well formed', async ({ page }) => {
  // POSSIBLE BUG: presentation-slides has no All-in-One Teaching Kit shortcut in main.
  for (const tool of ['lesson-plan', 'question-paper', 'presentation-slides']) {
    await page.goto(`/app/${tool}`);
    const link = page.locator('main a[href*="all-in-one-teaching-kit"]').first();
    await expect(link, tool).toBeAttached();
    expect(await link.getAttribute('href'), tool).toMatch(/all-in-one-teaching-kit(\?.*)?$/);
  }
});

// ---------- in-app browsers and installed mode: no credits ----------
const agents = {
  'Android Messenger': 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/440.0.0.0;]',
  'iPhone Facebook': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/440.0.0.0;]',
};
for (const [name, userAgent] of Object.entries(agents)) {
  test(`STG-UX-003 (emulated) ${name} shows open-in-browser help`, async ({ browser }) => {
    const context = await browser.newContext({ userAgent, viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/');
    await page.getByRole('button', { name: /install/i }).first().click(); // VERIFY
    await expect(page.getByText(name.startsWith('Android') ? /chrome/i : /safari/i).first()).toBeVisible();
    await context.close();
  });
}

test('STG-UX-002 (emulated standalone) install button is hidden', async ({ page }) => {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query: string) => {
      const result = real(query);
      if (query.includes('display-mode: standalone')) Object.defineProperty(result, 'matches', { value: true });
      return result;
    };
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: /install app/i })).toHaveCount(0);
});

// ---------- principal account ----------
test('STG-PAY-004 (prices part) school top-up shows three packs', async ({ browser }) => {
  test.skip(!fs.existsSync('.auth/principal.json'), 'Log in the principal first');
  const context = await browser.newContext({ storageState: '.auth/principal.json' });
  const page = await context.newPage();
  await page.goto('/credits/checkout?type=school-topup');
  for (const text of [/1,000/, /5,000/, /10,000/, /1,500/, /7,000/, /12,000/]) {
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await context.close();
});

// ---------- saved documents: no credits, links come from .env ----------
const docs = ['DOC_QP', 'DOC_LESSON_EN', 'DOC_LESSON_NE', 'DOC_HOMEWORK', 'DOC_SHEET_ECD', 'DOC_TLM'];

for (const key of docs) {
  test(`STG-EXP-004/006 ${key} prints on white in dark mode`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openDoc(page, key);
    await page.emulateMedia({ colorScheme: 'dark', media: 'print' });
    const colour = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']).toContain(colour);
    await page.pdf({ path: info.outputPath(`${key}.pdf`), format: 'A4', printBackground: true }); // check by eye
  });

  test(`STG-EXP-007 ${key} Word has no text of 8 pt or less`, async ({ page }, info) => {
    await openDoc(page, key);
    const { xml } = await wordXml(page, info);
    const small = [...xml.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1]) / 2).filter((pt) => pt <= 8);
    expect(small).toEqual([]);
  });
}

test('STG-EXP-001 (saved documents) English Word files have no Devanagari', async ({ page }, info) => {
  await openDoc(page, 'DOC_LESSON_EN');
  const { text } = await wordXml(page, info);
  expect(text.split('\n').filter((l) => DEVANAGARI.test(l))).toEqual([]);
});

test('STG-EXP-002 (one document) Nepali Word file has no English in brackets', async ({ page }, info) => {
  await openDoc(page, 'DOC_LESSON_NE');
  const { text } = await wordXml(page, info);
  expect(text).toMatch(DEVANAGARI);
  expect(text.match(/\([A-Za-z][A-Za-z /&]{2,}\)/g) ?? []).toEqual([]);
});

test('STG-EXP-005 ECD sheet never says Grade 0', async ({ page }) => {
  // POSSIBLE BUG: DOC_SHEET_ECD currently resolves to a Grade 7 English worksheet, not ECD content.
  await openDoc(page, 'DOC_SHEET_ECD');
  await expect(page.locator('main')).toContainText(/nursery|ECD|नर्सरी/i);
  await expect(page.locator('main')).not.toContainText(/grade[ _:]*0\b/i);
  expect(await page.title()).not.toMatch(/grade[ _]*0\b/i);
});

test('STG-HW-005 teacher panel is hidden on paper', async ({ page }) => {
  // POSSIBLE BUG: DOC_SHEET_ECD opens a worksheet with no teacher notes/teacher panel.
  await openDoc(page, 'DOC_SHEET_ECD');
  const panel = page.getByText(/teacher notes|for teachers/i).first();
  await expect(panel).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(panel).toBeHidden();
});

test('STG-HW-007 (footer part) no parent signature on homework plan', async ({ page }) => {
  await openDoc(page, 'DOC_HOMEWORK');
  await expect(page.locator('main')).not.toContainText(/parent.{0,3}s? signature/i);
});

test('STG-TLM-001 video panel loads no player before a click and hides on paper', async ({ page }) => {
  await openDoc(page, 'DOC_TLM');
  const panel = page.getByText(/video reference|youtube/i).first(); // VERIFY
  await expect(panel).toBeVisible();
  await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0);
  await page.emulateMedia({ media: 'print' });
  await expect(panel).toBeHidden();
});

test('STG-TLM-003 (TLM view) no emojis or print hint', async ({ page }) => {
  // POSSIBLE BUG: DOC_TLM contains the emoji "🍎" in the generated TLM content.
  await openDoc(page, 'DOC_TLM');
  const main = page.locator('main');
  await expect(main).not.toContainText(/automatically hidden when printing/i);
  expect((await main.innerText()).match(/\p{Extended_Pictographic}/gu) ?? []).toEqual([]);
});

test('STG-QP-010 (copy part) copied text has no dollar maths or control characters', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openDoc(page, 'DOC_QP');
  await page.getByLabel('Download options').click();
  await page.getByRole('button', { name: /^Copy text/ }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text.length).toBeGreaterThan(100);
  expect(text).not.toMatch(/\$[^$\n]*[\\^_][^$\n]*\$/);
  expect(text).not.toMatch(/[\x00-\x08\x0B\x0C\x0E-\x1F]/);
});

// ---------- spends credits ----------
async function fillLesson(page: Page, topic: string) {
  await page.goto('/app/lesson-plan');
  await page.getByLabel('Institute name').fill('QA School');
  await pick(page, /^Grade/, 'Grade 7');
  await pick(page, /^Subject/, 'Mathematics');
  await pick(page, /^Chapter/, /./);
  await page.getByPlaceholder(/Definition & Types/).fill(topic);
  await page.getByRole('radio', { name: 'English', exact: true }).check({ force: true });
}

test('STG-EXP-003 control characters do not break generation (5 cr)', async ({ page }) => {
  test.skip(!paid, 'Set RUN_PAID=yes');
  await fillLesson(page, 'Sets\u0001\u0007 and \u001F types');
  await page.getByRole('button', { name: 'Generate Lesson Plan' }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 200_000 });
});

test('STG-DFT-003 draft is cleared after success (5 cr)', async ({ page }) => {
  test.skip(!paid, 'Set RUN_PAID=yes');
  await fillLesson(page, 'Draft clear check');
  await page.getByRole('button', { name: 'Generate Lesson Plan' }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 200_000 });
  await page.goto('/app/lesson-plan');
  await page.waitForTimeout(4_000);
  await expect(page.getByPlaceholder(/Definition & Types/)).toHaveValue('');
});

test('STG-DFT-004 abort refunds once and keeps the draft', async ({ page }) => {
  test.skip(!paid, 'Set RUN_PAID=yes');
  const before = await balance(page);
  await fillLesson(page, 'Abort check');
  await page.getByRole('button', { name: 'Generate Lesson Plan' }).click();
  await page.getByRole('button', { name: /abort/i }).click();
  await page.waitForTimeout(20_000); // give a late result or refund time to arrive
  expect(await balance(page)).toBe(before);
  await page.goto('/app/lesson-plan');
  await expect(page.getByPlaceholder(/Definition & Types/)).toHaveValue('Abort check');
});
