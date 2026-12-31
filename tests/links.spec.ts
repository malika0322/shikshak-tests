import { test, expect } from '@playwright/test';

test('home page opens', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Shikshak/);
});

test('Log in URL opens login page', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true }))
    .toBeVisible();
  await expect(page).toHaveURL(/\/login/, { timeout: 30_000 });
});