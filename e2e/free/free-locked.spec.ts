import { test, expect, type Page } from '@playwright/test';

// Free account only. Nothing here generates, so no credits are spent.
test.use({ storageState: '.auth/free.json' });

const cases = [
  ['PRO-WORKSHEET-006', 'worksheet'],
  ['PRO-REPORTREMARKS-006', 'report-remarks'],
  ['PRO-CASRUBRIC-006', 'cas-rubric'],
  ['PRO-CHAPTERPLAN-001', 'chapter-plan'],
  ['PRO-ANNUALPLAN-002', 'annual-plan'],
  ['PRO-TERMBUNDLE-002', 'term-bundle'],
  ['PRO-REMEDIAL-003', 'remedial-plan'],
];

async function balance(page: Page) {
  await page.goto('/credits/buy');
  const line = page.getByText(/You have [\d,]+ credits/).first();
  await expect(line).toBeVisible();
  return (await line.innerText()).match(/You have ([\d,]+)/)![1];
}

for (const [id, tool] of cases) {
  test(`${id} (Free part) locked and not charged`, async ({ page }, info) => {
    const before = await balance(page);
    await page.goto(`/app/${tool}`);
    await expect(page.getByRole('heading').first()).toBeVisible();
    await info.attach(tool, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    await expect.soft(page.getByRole('button', { name: /^generate/i })).toHaveCount(0);
    await expect.soft(page.locator('main')).toContainText(/upgrade|locked|soon|\bpro\b/i);
    expect(await balance(page)).toBe(before);
  });
}
