import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('principal makes a teacher substitution sheet', async ({ page }) => {
  test.setTimeout(180_000);

  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/teacher-substitution');
  await expect(page.getByRole('heading', { name: 'Daily Teacher Substitution' }))
    .toBeVisible({ timeout: 30_000 });

  const checkList = page.getByRole('button', { name: 'Check the staff list' });
  const confirmed = page.getByText('Confirmed', { exact: true });

  // wait until the card shows one of the two states
  await expect(checkList.or(confirmed)).toBeVisible({ timeout: 30_000 });

  if (await checkList.isVisible()) {
    await checkList.click();
    await page.getByRole('button', { name: 'Yes, the list is current' }).click();
  }

  const next = page.getByRole('button', { name: 'Continue' });
  await expect(next).toBeEnabled();
  await next.click();

    // date and day are already filled with today
  await expect(page.getByRole('heading', { name: 'Who is absent?' })).toBeVisible();

  // pick one absent teacher
  await page.getByText('Pick absent teachers').click();
  await page.getByText('asha oli').first().click();
  await page.keyboard.press('Escape'); // close the list

  // signatures: the 2nd and 3rd text boxes
  const boxes = page.getByRole('main').getByRole('textbox');
  await boxes.nth(1).fill('Test Coordinator');
  await boxes.nth(2).fill('Test Headmaster');

  const make = page.getByRole('button', { name: /Make the sheet/ });
  await expect(make).toBeEnabled({ timeout: 15_000 });
  if (process.env.GENERATE === 'yes') {
    await make.click(); // 10 credits
    await page.waitForTimeout(15_000);
  }
});