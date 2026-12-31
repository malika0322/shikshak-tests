import { test, expect } from '@playwright/test';

const tools = ['worksheet', 'report-remarks', 'cas-rubric', 'grade-ledger', 'question-paper', 'chapter-plan', 'annual-plan', 'term-bundle', 'remedial-plan', 'all-in-one-teaching-kit'];

for (const tool of tools) {
  test(`${tool}: opens and fits a 360 px phone`, async ({ page }) => {
    await page.goto(`/app/${tool}`);
    await expect(page).toHaveURL(new RegExp(`/app/${tool}`));
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 30_000 });
    await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
}
