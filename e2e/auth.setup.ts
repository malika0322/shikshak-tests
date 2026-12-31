import { test as setup } from '@playwright/test';

const accounts = [
  { name: 'user', email: process.env.EMAIL, password: process.env.PASSWORD },
  { name: 'free', email: process.env.EMAIL_FREE, password: process.env.PASSWORD_FREE },
];

for (const { name, email, password } of accounts) {
  setup(`log in ${name}`, async ({ page }) => {
    if (!email || !password) throw new Error(`Missing login for "${name}" in .env`);
    await page.goto('/login');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.locator('input[type="password"]').press('Enter');
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
    await page.context().storageState({ path: `.auth/${name}.json` });
  });
}
