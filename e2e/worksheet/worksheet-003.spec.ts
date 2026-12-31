import { test, expect } from '@playwright/test';

test('PRO-WORKSHEET-003 Word download', async ({ page }) => {
  await page.goto(process.env.DOC_URL!);
  await page.getByRole('button', { name: /download/i }).first().click();
  const waiting = page.waitForEvent('download');
  await page.getByText(/word|docx/i).first().click();
  const file = await waiting;
  expect(file.suggestedFilename()).toMatch(/\.docx$/);
  await file.saveAs('worksheet-003.docx');
});