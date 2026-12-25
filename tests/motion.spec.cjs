const { test, expect } = require('@playwright/test');

const running = page => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
const triggers = page => page.evaluate(() => (window.ScrollTrigger ? window.ScrollTrigger.getAll().length : 0));
const scroll = page => page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));

for (const [surface, viewport] of [['desktop', { width: 1366, height: 768 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(surface, () => {
    test.use({ viewport });

    test('a device with animations turned off still gets the gentle animations', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'calm');
      await expect(page.locator('.motion-note')).toBeVisible();
      await scroll(page);
      await expect.poll(() => running(page)).toBeGreaterThan(5);
      expect(await triggers(page)).toBe(0);
    });

    test('full animations can be switched on there, and the choice is remembered', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await page.locator('[data-motion-full]').click();
      await expect(page.locator('.motion-note')).toBeHidden();
      await expect(page.locator('.motion-toggle')).toHaveAttribute('aria-pressed', 'true');
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
      await scroll(page);
      await expect.poll(() => triggers(page)).toBeGreaterThan(10);
    });

    test('the toggle stops and restarts the scroll effects', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/');
      await expect(page.locator('.motion-note')).toBeHidden();
      await scroll(page);
      await expect.poll(() => triggers(page)).toBeGreaterThan(10);
      await page.locator('.motion-toggle').click();
      await expect.poll(() => triggers(page)).toBe(0);
      await page.locator('.motion-toggle').click();
      await expect.poll(() => triggers(page)).toBeGreaterThan(10);
    });
  });
}

test('data saver does not switch the scroll effects off', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  await page.goto('/');
  await scroll(page);
  await expect.poll(() => triggers(page)).toBeGreaterThan(10);
});

test('top bar fits the smallest phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const [brand, actions] = await Promise.all(['.brand', '.top-actions'].map(s => page.locator(s).boundingBox()));
  expect(brand.x + brand.width).toBeLessThanOrEqual(actions.x);
  expect(actions.x + actions.width).toBeLessThanOrEqual(320);
});
