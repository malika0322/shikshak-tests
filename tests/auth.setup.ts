import { test as setup, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

setup('save login', async ({ page }) => {
  setup.setTimeout(90_000);

  if (existsSync('playwright/.auth/user.json')) {
    return;
  }

  const email = process.env.TEST_EMAIL;
  const password = process.env.TEST_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'Missing TEST_EMAIL or TEST_PASSWORD. Add them to .env or set them in the environment.',
    );
  }

  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
  await page.context().storageState({ path: 'playwright/.auth/user.json' });
  await page.waitForTimeout(5_000); // only for watching
});