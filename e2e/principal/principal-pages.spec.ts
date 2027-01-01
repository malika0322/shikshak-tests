import { test, expect, type Browser } from '@playwright/test';

// School principal pages. Nothing here saves or generates.
const STATE = '.auth/principal.json';
const EMPTY = { cookies: [], origins: [] };

test.beforeAll(async ({ browser }: { browser: Browser }) => {
  const email = process.env.EMAIL_PRINCIPAL;
  const password = process.env.PASSWORD_PRINCIPAL;
  if (!email || !password) throw new Error('Add EMAIL_PRINCIPAL and PASSWORD_PRINCIPAL to .env');
  const context = await browser.newContext({ storageState: EMPTY });
  const page = await context.newPage();
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('input[type="password"]').press('Enter');
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  await context.storageState({ path: STATE });
  await context.close();
});

const pages = [
  { path: '/app/routine', heading: 'Weekly Class Routine', next: 'Continue to the routine' },
  { path: '/app/exam-duty', heading: 'Exam Duty', next: 'Continue to the exam setup' },
  { path: '/school/substitution', heading: 'Daily Teacher Substitution', next: 'Continue' },
  { path: '/school/staff', heading: 'Staff list' },
];

for (const { path, heading, next } of pages) {
  test.describe(path, () => {
    test.use({ storageState: STATE });

    test('opens and fits a 360 px phone', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    });

    if (next) {
      test('cannot continue before the lists are checked', async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('button', { name: next, exact: true })).toBeDisabled();
      });
    }
  });
}
