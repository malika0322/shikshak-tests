import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test('exam duty roster', async ({ page }) => {
  test.setTimeout(240_000);
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/exam-duty');
  const next = page.getByRole('button', { name: 'Continue to the exam setup' });
  await expect(next).toBeVisible({ timeout: 30_000 });

  // confirm the staff list, then the room list
  for (const name of ['Check the staff list', 'Check the room list']) {
    const check = page.getByRole('button', { name, exact: true });
    if (await check.isVisible()) {
      await check.click();
      await page.getByRole('button', { name: 'Yes, the list is current' }).click();
      await expect(check).toBeHidden();
    }
  }
  await next.click();

  const examName = page.getByRole('textbox', { name: /^Exam name/ });
  const academicYear = page.getByRole('textbox', { name: /^Academic year \(BS\)/ });
  const examDate = page.getByRole('textbox', { name: 'Date (BS)', exact: true });
  const examTime = page.getByRole('textbox', { name: 'Time', exact: true });

  await expect(examName).toBeVisible();
  await examName.fill('Third Terminal Exam');
  await academicYear.fill('2083');
  await examDate.fill('2083/09/20');
  await examTime.fill('10:00 - 1:00');

  const build = page.getByRole('button', { name: /Build the roster/ });
  await expect(build).toBeVisible();

  if (process.env.GENERATE === 'yes') {
    await build.click(); // 50 credits
    await expect(page.getByText('No roster has been made yet.'))
      .toBeHidden({ timeout: 60_000 });
  }
  await page.waitForTimeout(5_000);
});
