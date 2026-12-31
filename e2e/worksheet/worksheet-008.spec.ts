import { test, expect } from '@playwright/test';

test('PRO-WORKSHEET-008 dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(process.env.DOC_URL!);
  const heading = page.locator('main').getByRole('heading').first();
  await expect(heading).toBeVisible();

  // The background behind the document heading
  const colour = await heading.evaluate((el) => {
    let node: Element | null = el;
    while (node && getComputedStyle(node).backgroundColor === 'rgba(0, 0, 0, 0)') node = node.parentElement;
    return node ? getComputedStyle(node).backgroundColor : 'none';
  });
  await page.screenshot({ path: 'worksheet-008.png', fullPage: true });
  console.log('Paper colour:', colour);
});