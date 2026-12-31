import { test } from '@playwright/test';
import fs from 'node:fs';

const tools = ['worksheet', 'report-remarks', 'cas-rubric', 'grade-ledger', 'question-paper', 'chapter-plan', 'annual-plan', 'term-bundle', 'remedial-plan', 'all-in-one-teaching-kit'];

// Saves each form's structure to forms/. No credits are spent.
for (const tool of tools) {
  test(`capture ${tool}`, async ({ page }) => {
    await page.goto(`/app/${tool}`);
    await page.getByRole('heading', { level: 1 }).first().waitFor();
    await page.waitForTimeout(5_000);
    fs.mkdirSync('forms', { recursive: true });
    fs.writeFileSync(`forms/${tool}.txt`, await page.locator('main').ariaSnapshot());
  });
}
