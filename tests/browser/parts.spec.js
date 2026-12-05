import { test, expect } from "@playwright/test";

for (const theme of ["light", "dark"]) {
  test(`Parts filters and reset remain usable in ${theme} mode on mobile`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#parts');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.getByLabel('Filter part category').selectOption('electrical');
    await expect(page.locator('#parts-results .library-card')).toHaveCount(2);
    await expect(page.locator('#parts-results [role="status"]')).toHaveText('2 components');
    await page.getByRole('textbox', { name: 'Search parts' }).fill('no matching component');
    await expect(page.getByRole('heading', { name: 'No matching components' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear search and filters' }).click();
    await expect(page.locator('#parts-results .library-card')).toHaveCount(9);
    await expect(page.getByRole('textbox', { name: 'Search parts' })).toHaveValue('');
    await expect(page.getByLabel('Filter part category')).toHaveValue('all');
    await page.getByRole('button', { name: 'Explore part: Battery', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('Stores electrical energy');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
