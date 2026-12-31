import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

const tools = ['lesson-plan', 'question-paper', 'teacher-diary', 'tlm-guide'];

for (const tool of tools) {
  test(`${tool} page opens`, async ({ page }) => {
    await page.goto(`/app/${tool}`);
    await expect(page).toHaveURL(new RegExp(`/app/${tool}`));
    await expect(page.getByRole('heading', { level: 1 }).first())
      .toBeVisible({ timeout: 30_000 });
  });
}