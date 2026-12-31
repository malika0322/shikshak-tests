// Checks on already generated documents. No credits are spent.
// Put one finished document link per tool in .env. A tool without a link is skipped.
import { test, expect, type Page } from '@playwright/test';
import JSZip from 'jszip';
import fs from 'node:fs';

// $env:PRINCIPAL="yes" runs these on the principal account, using the P_ values from .env
if (process.env.PRINCIPAL === 'yes') {
  test.use({ storageState: '.auth/principal.json' });
  for (const key of ['SCHOOL_NAME', 'SCHOOL_ADDRESS', 'DOC_URL', 'DOC_CASRUBRIC', 'DOC_REPORTREMARKS', 'DOC_REMEDIAL', 'DOC_CHAPTERPLAN']) {
    const value = process.env[`P_${key}`];
    if (value) process.env[key] = value;
    else delete process.env[key];
  }
}

async function open(page: Page, key: string) {
  const url = process.env[key];
  test.skip(!url, `Add ${key} to .env`);
  await page.goto(url!);
  await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 30_000 });
}

// The Download control is not exposed as a button, so match its visible text too
function downloadControl(page: Page) {
  const main = page.locator('main');
  return main.getByRole('button', { name: /download/i }).or(main.getByText('Download', { exact: true })).first();
}

async function header(page: Page) {
  const { SCHOOL_NAME, SCHOOL_ADDRESS } = process.env;
  test.skip(!SCHOOL_NAME || !SCHOOL_ADDRESS, 'Add SCHOOL_NAME and SCHOOL_ADDRESS to .env');
  await expect(page.locator('main')).toContainText(SCHOOL_NAME!);
  await expect(page.locator('main')).toContainText(SCHOOL_ADDRESS!);
}

async function word(page: Page, id: string, answerKey = false) {
  await downloadControl(page).click({ timeout: 15_000 }); // VERIFY
  if (answerKey) await page.getByText('Include answer key').first().click({ timeout: 15_000 }); // VERIFY
  const waiting = page.waitForEvent('download');
  await page.getByText('Word (.docx)').first().click({ timeout: 15_000 });
  const file = await waiting;
  expect(file.suggestedFilename()).toMatch(/\.docx$/);
  const path = test.info().outputPath(`${id}.docx`);
  await file.saveAs(path);
  const zip = await JSZip.loadAsync(fs.readFileSync(path));
  const xml = async (name: RegExp) =>
    (await Promise.all(zip.file(name).map((f) => f.async('string')))).join('');
  const text = (await xml(/^word\/(document|header\d*)\.xml$/)).replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  const footer = await xml(/^word\/footer\d*\.xml$/);
  await test.info().attach(`${id}.docx`, { path });
  return { text, footer, body: await xml(/^word\/document\.xml$/) };
}

async function letterhead(page: Page, id: string) {
  const { SCHOOL_NAME, SCHOOL_ADDRESS } = process.env;
  test.skip(!SCHOOL_NAME || !SCHOOL_ADDRESS, 'Add SCHOOL_NAME and SCHOOL_ADDRESS to .env');
  const doc = await word(page, id);
  expect(doc.text).toContain(SCHOOL_NAME!.replace(/&/g, '&amp;'));
  expect(doc.text).toContain(SCHOOL_ADDRESS!.replace(/&/g, '&amp;'));
  return doc;
}

async function print(page: Page, id: string) {
  const download = downloadControl(page); // VERIFY
  await expect(download).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(download).toBeHidden();
  await page.pdf({ path: test.info().outputPath(`${id}.pdf`), format: 'A4' });
}

async function phone(page: Page) {
  await page.setViewportSize({ width: 360, height: 740 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
}

// Brightness (0 to 255) of the background behind an element
async function brightness(page: Page) {
  return page.locator('body').evaluate((el) => {
    let node: Element | null = el;
    while (node && getComputedStyle(node).backgroundColor === 'rgba(0, 0, 0, 0)') node = node.parentElement;
    const canvas = document.createElement('canvas').getContext('2d')!;
    canvas.fillStyle = node ? getComputedStyle(node).backgroundColor : '#fff';
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
    return (r + g + b) / 3;
  });
}

async function whitePaper(page: Page) {
  await page.emulateMedia({ colorScheme: 'dark' });
  // The site has its own theme switch (moon icon in the top bar)
  if ((await brightness(page)) >= 100) {
    await page.getByRole('button', { name: /dark|theme|अँध्यारो/i }).first().click({ timeout: 10_000 }); // VERIFY
  }
  await expect.poll(() => brightness(page), { message: 'Page did not turn dark' }).toBeLessThan(100);
  // The paper is the large white block under the page title and toolbar
  const whiteSheet = await page.locator('main').evaluate((main) => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    return [...main.querySelectorAll('*')].some((el) => {
      const box = el.getBoundingClientRect();
      if (box.width < 500 || box.height < 300) return false;
      // Paint the colour to read it, because it may not be written as rgb()
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = getComputedStyle(el).backgroundColor;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data;
      return Math.min(r, g, b) > 230 && alpha > 230;
    });
  });
  expect(whiteSheet, 'Document paper is white').toBe(true);
}

test('PRO-WORKSHEET-007 document on a 360 px phone', async ({ page }) => {
  await open(page, 'DOC_URL');
  await phone(page);
});
test('PRO-WORKSHEET-014 header shows school name and address', async ({ page }) => {
  await open(page, 'DOC_URL');
  await header(page);
});

test('PRO-CASRUBRIC-003 Word download with letterhead', async ({ page }) => {
  await open(page, 'DOC_CASRUBRIC');
  await letterhead(page, 'casrubric-003');
});
test('PRO-CASRUBRIC-004 PDF and print', async ({ page }) => {
  await open(page, 'DOC_CASRUBRIC');
  await print(page, 'casrubric-004');
});
test('PRO-CASRUBRIC-007 document on a 360 px phone', async ({ page }) => {
  await open(page, 'DOC_CASRUBRIC');
  await phone(page);
});
test('PRO-CASRUBRIC-008 dark mode keeps white paper', async ({ page }) => {
  await open(page, 'DOC_CASRUBRIC');
  await whitePaper(page);
});
test('PRO-CASRUBRIC-014 Word letterhead, address and page footer', async ({ page }) => {
  await open(page, 'DOC_CASRUBRIC');
  const doc = await letterhead(page, 'casrubric-014');
  expect(doc.footer).toMatch(/PAGE/);
});
test('PRO-CASRUBRIC-015 header shows school name and address', async ({ page }) => {
  await open(page, 'DOC_CASRUBRIC');
  await header(page);
});

test('PRO-REPORTREMARKS-003 Word download with letterhead', async ({ page }) => {
  await open(page, 'DOC_REPORTREMARKS');
  await letterhead(page, 'reportremarks-003');
});
test('PRO-REPORTREMARKS-004 PDF and print', async ({ page }) => {
  await open(page, 'DOC_REPORTREMARKS');
  await print(page, 'reportremarks-004');
});
test('PRO-REPORTREMARKS-007 document on a 360 px phone', async ({ page }) => {
  await open(page, 'DOC_REPORTREMARKS');
  await phone(page);
});
test('PRO-REPORTREMARKS-008 dark mode keeps white paper', async ({ page }) => {
  await open(page, 'DOC_REPORTREMARKS');
  await whitePaper(page);
});
test('PRO-REPORTREMARKS-014 header shows school name and address', async ({ page }) => {
  await open(page, 'DOC_REPORTREMARKS');
  await header(page);
});

test('PRO-REMEDIAL-007 Word download and print', async ({ page }) => {
  await open(page, 'DOC_REMEDIAL');
  await word(page, 'remedial-007');
  await page.reload();
  await print(page, 'remedial-007');
});

test('PRO-CHAPTERPLAN-006 header, dark mode and Word letterhead', async ({ page }) => {
  await open(page, 'DOC_CHAPTERPLAN');
  await header(page);
  await whitePaper(page);
  await letterhead(page, 'chapterplan-006');
});

for (const [id, tool] of [['PRO-REPORTREMARKS-006', 'report-remarks'], ['PRO-TERMBUNDLE-002', 'term-bundle']]) {
  test(`${id} Free account sees it locked`, async ({ browser }) => {
    const context = await browser.newContext({ storageState: '.auth/free.json' });
    const page = await context.newPage();
    await page.goto(`/app/${tool}`);
    await expect(page.getByText(/upgrade|locked|soon/i).first()).toBeVisible(); // VERIFY
    await expect(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
    await context.close();
  });
}

test('PRO-WORKSHEET-015 Word with answer key puts answers on a separate last page', async ({ page }) => {
  await open(page, 'DOC_URL');
  const { body } = await word(page, 'worksheet-015', true);
  const key = body.search(/Answer Key|उत्तर कुञ्जिका/i);
  expect(key, 'Answer key is in the file').toBeGreaterThan(-1);
  const pageBreak = /w:type="page"|<w:pageBreakBefore|<w:sectPr/;
  expect(body.slice(0, key + 500), 'Page break before the answer key').toMatch(pageBreak);
});

test('PRO-WORKSHEET-016 answer key is off by default in Word and PDF', async ({ page }) => {
  await open(page, 'DOC_URL');
  const { text } = await word(page, 'worksheet-016');
  expect(text).not.toMatch(/Answer Key|उत्तर कुञ्जिका/i);
  await page.reload();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('Teacher Answer Key & Guide').filter({ visible: true })).toHaveCount(0);
  await page.pdf({ path: test.info().outputPath('worksheet-016.pdf'), format: 'A4' });
});

test('PRO-WORKSHEET-017 print with answer key includes the answers', async ({ page }) => {
  await open(page, 'DOC_URL');
  await downloadControl(page).click({ timeout: 15_000 });
  await page.getByText('Include answer key').first().click({ timeout: 15_000 }); // VERIFY
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('Teacher Answer Key & Guide').filter({ visible: true }).first()).toBeVisible();
  await page.pdf({ path: test.info().outputPath('worksheet-017.pdf'), format: 'A4' });
});

// These two need an English document behind the link
for (const [id, key] of [['PRO-CASRUBRIC-002', 'DOC_CASRUBRIC'], ['PRO-REPORTREMARKS-002', 'DOC_REPORTREMARKS']]) {
  test(`${id} English document has no Devanagari`, async ({ page }) => {
    await open(page, key);
    const lines = (await page.locator('main').innerText()).split('\n');
    expect(lines.filter((line) => /[\u0900-\u097F]/.test(line)), 'Lines with Devanagari').toEqual([]);
  });
}

test('PRO-EDGE-011 all Pro tools on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const tool of ['worksheet', 'report-remarks', 'cas-rubric', 'grade-ledger', 'question-paper', 'chapter-plan', 'annual-plan', 'term-bundle', 'remedial-plan', 'all-in-one-teaching-kit']) {
    await page.goto(`/app/${tool}`);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 30_000 });
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(width, tool).toBeLessThanOrEqual(360);
  }
});

for (const key of ['DOC_URL', 'DOC_CASRUBRIC', 'DOC_REPORTREMARKS', 'DOC_REMEDIAL', 'DOC_CHAPTERPLAN']) {
  test(`PRO-EDGE-017 dark mode on ${key}`, async ({ page }) => {
    await open(page, key);
    await whitePaper(page);
  });
}
