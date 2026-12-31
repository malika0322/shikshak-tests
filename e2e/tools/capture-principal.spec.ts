// Saves the structure of each principal page into forms/. Nothing is submitted.
import { test } from '@playwright/test';
import fs from 'node:fs';

test.use({ storageState: '.auth/principal.json' });

for (const path of ['/school', '/school/staff', '/school/routine', '/school/substitution', '/app/exam-duty', '/app/routine']) {
  const name = 'principal' + path.replaceAll('/', '-');
  test(`capture ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForTimeout(8_000);
    fs.mkdirSync('forms', { recursive: true });
    fs.writeFileSync(`forms/${name}.txt`, `URL: ${page.url()}\n` + (await page.locator('body').ariaSnapshot()), 'utf8');
  });
}
