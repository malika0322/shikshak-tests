import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('principal generates a school notice', async ({ page }) => {
  test.setTimeout(240_000);

  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/notice-design');

  const generate = page.getByRole('button', { name: /Generate Notice Design/ });
  await expect(generate).toBeEnabled({ timeout: 30_000 });
  if (process.env.GENERATE === 'yes') {
    await generate.scrollIntoViewIfNeeded();
    await generate.click();
    await page.waitForTimeout(60_000);
  }
});