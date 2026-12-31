import { test as setup, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

setup('save principal login', async ({ page }) => {
  setup.setTimeout(90_000);

  if (existsSync('playwright/.auth/principal.json')) {
    return;
  }

  const email = process.env.PRINCIPAL_EMAIL;
  const password = process.env.PRINCIPAL_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'Missing PRINCIPAL_EMAIL or PRINCIPAL_PASSWORD. Add them to .env or set them in the environment.',
    );
  }

  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('College Portal').first()).toBeVisible({ timeout: 60_000 });
  await page.context().storageState({ path: 'playwright/.auth/principal.json' });
});