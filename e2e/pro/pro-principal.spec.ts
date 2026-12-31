// School principal cases, using locators from the older tests in the tests folder.
import { test, expect, type Page } from '@playwright/test';
import JSZip from 'jszip';
import fs from 'node:fs';
import { paid } from './helpers';

test.use({ storageState: '.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => { await skip.click(); });
});

async function credits(page: Page) {
  const badge = page.getByText(/[\d,]+\s*Credits/).first();
  await expect(badge).toBeVisible({ timeout: 30_000 });
  return Number((await badge.innerText()).replace(/\D/g, ''));
}

const field = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).last().locator('xpath=following::input[1]');

// A generating test saves its document link here, so the Word test can open it
const linkFile = (key: string) => `.auth/${key}.txt`;
const saveLink = (key: string, url: string) => fs.writeFileSync(linkFile(key), url);

async function word(page: Page, key: string) {
  if (!process.env[key] && fs.existsSync(linkFile(key))) process.env[key] = fs.readFileSync(linkFile(key), 'utf8');
  test.skip(!process.env[key], `Add ${key} to .env`);
  await page.goto(process.env[key]!);

  const downloadControl = page.locator('main').getByRole('button', { name: /download/i })
    .or(page.locator('main').getByText('Download', { exact: true }))
    .filter({ visible: true }).first();
  await expect(downloadControl).toBeVisible({ timeout: 30_000 });
  await downloadControl.click();

  const wordOption = page.getByText(/Word\s*(\(.docx\)|document)|\.docx/i).filter({ visible: true }).first();
  await expect(wordOption).toBeVisible({ timeout: 15_000 });
  const waiting = page.waitForEvent('download', { timeout: 60_000 });
  await wordOption.click();

  // Nepali documents ask which font to use.
  const fontDialog = page.getByRole('dialog', { name: 'Which Nepali font do you want?' });
  if (await fontDialog.waitFor({ state: 'visible', timeout: 5_000 }).then(() => true, () => false)) {
    await fontDialog.getByRole('button', { name: 'Download', exact: true }).click();
  }
  const path = test.info().outputPath(`${key}.docx`);
  await (await waiting).saveAs(path);
  const zip = await JSZip.loadAsync(fs.readFileSync(path));
  const xml = async (name: RegExp) => (await Promise.all(zip.file(name).map((f) => f.async('string')))).join('');
  const plain = (s: string) => s.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  const body = await xml(/^word\/document\.xml$/);
  return { body, text: plain(body + (await xml(/^word\/header\d*\.xml$/))), footer: plain(await xml(/^word\/footer\d*\.xml$/)) };
}

const schoolName = () => {
  test.skip(!process.env.P_SCHOOL_NAME, 'Add P_SCHOOL_NAME to .env');
  return process.env.P_SCHOOL_NAME!;
};

// ---- Meeting minutes ----
test('TPRO-SMC-001 minutes cost 10 credits once (10 credits)', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  await page.goto('/app/smc-minutes');
  await expect(page.getByRole('heading', { name: 'Meeting Minutes', exact: true })).toBeVisible({ timeout: 30_000 });
  const before = await credits(page);
  await field(page, 'Chairperson name').fill('Test Chairperson');
  await page.getByPlaceholder('Agenda item').fill('Annual sports week');
  await page.getByPlaceholder('What was decided (optional)').fill('Hold it in Magh.');
  await page.getByRole('button', { name: 'Make the minutes' }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 220_000 });
  saveLink('DOC_SMC', page.url());
  await page.reload();
  expect(await credits(page)).toBe(before - 10);
});

test('TPRO-SMC-004 minutes Word file has letterhead and footer', async ({ page }) => {
  const name = schoolName();
  const doc = await word(page, 'DOC_SMC');
  expect(doc.text).toContain(name);
  expect(doc.body).toContain('<w:tbl');
  expect(doc.footer).toContain(name);
});

// ---- Room list and staff list (nothing is saved) ----
test('TPRO-ROOMLIST-001 default teachers per room type', async ({ page }) => {
  await page.goto('/school/rooms');
  await expect(page.getByRole('heading', { name: 'Room list', exact: true })).toBeVisible({ timeout: 30_000 });
  const teachers = field(page, 'Teachers needed');
  await expect(teachers).toHaveValue('2');
  await page.locator('select').first().selectOption({ label: 'Hall' });
  await expect(teachers).toHaveValue('3');
});

test('TPRO-STAFFLIST-005 short code is made from the initials', async ({ page }) => {
  await page.goto('/school/staff');
  await field(page, 'Name').pressSequentially('Ram Bahadur Thapa');
  await expect(field(page, 'Short code')).toHaveValue(/^RBT\d*$/);
  await page.reload();
  await field(page, 'Name').pressSequentially('राम बहादुर थापा');
  await expect(field(page, 'Short code')).toHaveValue(/^[A-Za-z0-9]+$/);
});

test('TPRO-STAFFLIST-004 Invite is off on a line with no email', async ({ page }) => {
  await page.goto('/school/staff');
  await expect(page.getByRole('heading', { name: 'Staff list', exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('row').getByRole('button', { name: 'Invite', disabled: true }).first()).toBeVisible();
});

test('TPRO-LISTCHECK-001 is this list current pop-up', async ({ page }) => {
  await page.goto('/app/exam-duty');
  const check = page.getByRole('button', { name: 'Check the staff list', exact: true });
  await expect(page.getByRole('button', { name: 'Continue to the exam setup' })).toBeVisible({ timeout: 30_000 });
  test.skip(!(await check.isVisible()), 'List already confirmed, the button is not shown');
  await check.click();
  await expect(page.getByRole('button', { name: 'Yes, the list is current' })).toBeVisible();
});

// ---- Exam duty ----
test('TPRO-EXAMDUTY-001 roster costs 50 credits once (50 credits)', async ({ page }) => {
  test.skip(!paid, 'Spends credits: set RUN_PAID=yes');
  test.setTimeout(300_000);
  await page.goto('/app/exam-duty');
  const next = page.getByRole('button', { name: 'Continue to the exam setup' });
  await expect(next).toBeVisible({ timeout: 30_000 });
  const before = await credits(page);
  for (const name of ['Check the staff list', 'Check the room list']) {
    const check = page.getByRole('button', { name, exact: true });
    if (await check.isVisible()) {
      await check.click();
      await page.getByRole('button', { name: 'Yes, the list is current' }).click();
      await expect(check).toBeHidden();
    }
  }
  await next.click();
  await page.getByRole('textbox', { name: /^Exam name/ }).fill(`Automation Exam ${Date.now()}`);
  await page.getByRole('textbox', { name: /^Academic year \(BS\)/ }).fill('2083');
  await page.getByRole('textbox', { name: 'Date (BS)', exact: true }).fill('2083/09/20');
  await page.getByRole('textbox', { name: 'Time', exact: true }).fill('10:00 - 1:00');
  await page.getByRole('button', { name: /Build the roster/ }).click();
  await expect(page.getByText('No roster has been made yet.')).toBeHidden({ timeout: 60_000 });
  await page.waitForTimeout(5_000);
  saveLink('DOC_EXAMDUTY', page.url());
  await page.reload();
  expect(await credits(page)).toBe(before - 50);
});

test('TPRO-EXAMDUTY-006 roster Word file', async ({ page }) => {
  const name = schoolName();
  const doc = await word(page, 'DOC_EXAMDUTY');
  expect(doc.text).toContain(name);
  expect(doc.body).toContain('w:orient="landscape"');
  expect(doc.footer).toContain(name);
});

// ---- Routine ----
test('TPRO-ROUTINE-009 routine Word file is A4 landscape', async ({ page }) => {
  const name = schoolName();
  const doc = await word(page, 'DOC_ROUTINE');
  expect(doc.text).toContain(name);
  expect(doc.body).toMatch(/<w:pgSz[^>]*w:w="168\d\d"[^>]*w:orient="landscape"|<w:pgSz[^>]*w:orient="landscape"[^>]*w:w="168\d\d"/);
});

test('TPRO-ROUTINE-010 all entry points open the routine page', async ({ page }) => {
  await page.goto('/school');
  await page.locator('a[href*="routine"]').filter({ visible: true }).first().click({ timeout: 20_000 }); // VERIFY
  await expect(page).toHaveURL(/\/app\/routine/);
  await page.goto('/school/routine');
  await expect(page).toHaveURL(/\/app\/routine/);
  await expect(page.getByRole('heading', { name: 'Weekly Class Routine' })).toBeVisible({ timeout: 30_000 });
});

test('TPRO-ROUTINE-003 a Teams Plus principal sees it locked', async ({ page }) => {
  test.skip(process.env.PRINCIPAL_PLAN !== 'teamplus', 'Only for a Teams Plus school: set PRINCIPAL_PLAN=teamplus');
  await page.goto('/app/routine');
  await expect(page.getByText(/Teams Pro/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: /Build the routine|Continue to the routine/ })).toHaveCount(0);
});

// ---- Substitution and question paper documents ----
test('TPLUS-SUBST-008 sheet has the school header in Word and on screen', async ({ page }) => {
  const name = schoolName();
  const doc = await word(page, 'DOC_SUBST');
  await expect(page.locator('main')).toContainText(name);
  expect(doc.text).toContain(name);
});

test('PRO-QPSETS-006 three sets with guides start on their own pages', async ({ page }) => {
  const doc = await word(page, 'DOC_QPSETS');
  const breaks = doc.body.match(/w:type="page"|<w:pageBreakBefore|<w:sectPr/g) ?? [];
  expect(breaks.length, '3 sets and 3 guides need at least 6 parts').toBeGreaterThanOrEqual(6);
});
