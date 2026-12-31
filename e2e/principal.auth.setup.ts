import { test as setup } from '@playwright/test';

setup('log in principal', async ({ page }) => {
  setup.setTimeout(100_000);
  const email = process.env.EMAIL_PRINCIPAL;
  const password = process.env.PASSWORD_PRINCIPAL;
  if (!email || !password) throw new Error('Add EMAIL_PRINCIPAL and PASSWORD_PRINCIPAL to .env');

  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('input[type="password"]').press('Enter');

  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  await page.context().storageState({ path: '.auth/principal.json' });
});
