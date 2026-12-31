import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/principal.json' });

test.beforeEach(async ({ page }) => {
  const skip = page.getByText('Skip Tutorial');
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
});

test.describe('College profile', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/school/profile');
    await expect(page.getByRole('heading', { name: 'College profile' }))
      .toBeVisible({ timeout: 30_000 });
  });

  test('registered name cannot be edited', async ({ page }) => {
    await expect(page.getByRole('textbox').first()).not.toBeEditable();
  });

  test('address shows in the preview (not saved)', async ({ page }) => {
    await page.getByPlaceholder('e.g. Tripureshwor').fill('Test Address 123');
    await expect(page.getByText('Test Address 123').first()).toBeVisible();
  });

  test('logo upload area is shown', async ({ page }) => {
    await expect(page.getByText('Click to choose college logo image')).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(1);
  });

  // changes the real staging profile, so it runs only when you ask
  test('saves address and logo', async ({ page }, testInfo) => {
    test.skip(process.env.SAVE !== 'yes', 'set SAVE=yes to run');
    const address = page.getByPlaceholder('e.g. Tripureshwor');

    await address.fill('Bhaktapur');
    await page.locator('input[type="file"]').setInputFiles('tests/files/logo.png');
    await page.waitForTimeout(3_000); // let the logo load
    await page.getByRole('button', { name: 'Save changes' }).click();
    await page.waitForTimeout(5_000); // let it save

    await page.reload();
    await expect(address).toHaveValue('Bhaktapur', { timeout: 30_000 });
    await testInfo.attach('profile-after-save', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
  });
});
