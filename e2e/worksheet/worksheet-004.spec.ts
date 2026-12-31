import { test, expect } from '@playwright/test';

test('PRO-WORKSHEET-004 PDF print', async ({ page }) => {
  await page.goto(process.env.DOC_URL!);
  const download = page.getByRole('button', { name: /download/i }).first();
  await expect(download).toBeVisible();

  await page.emulateMedia({ media: 'print' });
  await expect(download).toBeHidden();
  await page.pdf({ path: 'worksheet-004.pdf', format: 'A4' });
});