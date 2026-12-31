import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

test('TLM guide', async ({ page }) => {
  test.setTimeout(240_000);

  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });

  await page.goto('/app/tlm-guide');
  await expect(page.getByRole('heading', { name: 'Teaching Aids (TLM) Guide' }))
    .toBeVisible({ timeout: 30_000 });

  // Step 1
  await page.getByRole('textbox', { name: /Institute Name/ }).fill('Independent Educator');
  await expect(page.getByRole('button', { name: 'Class *' })).toContainText('Nursery');
  await expect(page.getByRole('button', { name: 'Subject *' })).toContainText('Numeracy & Rhymes');

  const topic = page.getByPlaceholder(/Fruits, My family/);
  await topic.fill('Counting fruits from 1 to 5');
  await expect(topic).toHaveValue('Counting fruits from 1 to 5');

  // Step 2
  await page.getByRole('radio', { name: 'English', exact: true }).check();

  const generate = page.getByRole('button', { name: 'Generate Low/Zero-Cost TLM Guide' });
  await expect(generate).toBeEnabled();

    if (process.env.GENERATE === 'yes') {
    await generate.click();

    const video = page
      .locator('iframe[src*="youtube"], a[href*="youtube.com"], a[href*="youtu.be"]')
      .last(); // the one lowest on the page

    await expect(video).toBeVisible({ timeout: 180_000 });
    await video.scrollIntoViewIfNeeded();
    await video.click();

    await page.pause(); // watch it, then press Resume
  }
});