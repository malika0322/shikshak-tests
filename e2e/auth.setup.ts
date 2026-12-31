import { test as setup } from '@playwright/test';

setup('log in', async ({ page }) => {
  setup.setTimeout(200_000);
  const email = process.env.TEST_EMAIL;
  const password = process.env.TEST_PASSWORD;
  if (!email || !password) throw new Error('Set TEST_EMAIL and TEST_PASSWORD first');

  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('input[type="password"]').press('Enter');

  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  await page.context().storageState({ path: '.auth/user.json' });
});