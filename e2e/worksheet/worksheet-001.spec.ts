import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test('PRO-WORKSHEET-001 Nepali generation', async ({ page }) => {
  test.setTimeout(300_000);

  await test.step('Open worksheet', async () => {
    await page.goto('/app/worksheet');
    await expect(page.getByRole('heading', { name: 'Worksheet Generator' })).toBeVisible();
    // Saves the top bar so we can find the interface language switch
    fs.writeFileSync('header.txt', await page.locator('header').first().ariaSnapshot(), 'utf8');
  });

  await test.step('Fill the form', async () => {
    await expect(page.getByRole('textbox', { name: 'Subject' })).toHaveValue(/Grade 7/);

    const chapter = page.getByRole('checkbox', { name: /^Chapter 1:/ });
    await expect(chapter).toBeChecked();

    const nepali = page.getByRole('group', { name: 'Language' })
      .getByRole('radio', { name: 'नेपाली', exact: true });
    await nepali.dispatchEvent('click');
    await expect(nepali).toBeChecked();
  });

  await test.step('Submit', async () => {
    await page.getByRole('button', { name: 'Generate Worksheet' }).click();
    await expect(page).toHaveURL(/\/g\//, { timeout: 200_000 });
    console.log('Document link:', page.url());
  });

  await test.step('Read the finished document', async () => {
    const doc = page.locator('main');
    await expect(doc).toContainText(/[\u0900-\u097F]/, { timeout: 30_000 });
    const text = await doc.innerText();
    fs.writeFileSync('document-001.txt', text, 'utf8');
    expect(text).toMatch(/[०-९]/);
    expect(text).not.toMatch(/lorem ipsum|undefined|\{\{|\bTODO\b/i);
  });
});