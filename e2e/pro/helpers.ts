import { expect, type Page } from '@playwright/test';

// Tests that spend credits only run when RUN_PAID=yes
export const paid = process.env.RUN_PAID === 'yes';

export async function balance(page: Page, tool: string) {
  await page.goto(`/app/${tool}`);
  const credits = page.locator('main strong').filter({ hasText: /Credits/ });
  await expect(credits).toHaveText(/\d/);
  return Number((await credits.innerText()).replace(/\D/g, ''));
}

export async function generate(page: Page, button: string) {
  await page.getByRole('button', { name: button }).click();
  await expect(page).toHaveURL(/\/g\//, { timeout: 220_000 });
  await expect(page.locator('main').getByRole('heading').first()).toBeVisible({ timeout: 30_000 });
}
