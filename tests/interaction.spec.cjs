const { test, expect } = require('@playwright/test');
const { fixture, mockData } = require('./helpers.cjs');

test('footer is revealed at the bottom of the page on a tall screen', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await expect(page.locator('.foot')).toHaveClass(/\bin\b/);
});

test('activity labels are never cut off mid-word', async ({ page }) => {
  const stats = fixture();
  stats.events = ['pull_request_review', 'release', 'issue_comment'].map((type, index) => ({ ...stats.events[0], id: String(index), type, repo: `owner/repo-${index}` }));
  await mockData(page, stats);
  await page.goto('/');
  await expect(page.locator('#feed .t')).toHaveText(['PR', 'REL', 'NOTE']);
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('project dialog opens at its title', async ({ page }) => {
    await page.goto('/');
    await page.locator('.cards a.card').nth(2).tap();
    await expect(page.locator('.pj')).toBeVisible();
    await expect(page.locator('#pj-t')).toBeFocused();
    expect(await page.locator('.pj').evaluate(node => node.scrollTop)).toBe(0);
    await expect(page.locator('#pj-t')).toBeInViewport();
  });

  test('calendar popup closes when the calendar is swiped', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockData(page);
    await page.goto('/');
    await page.locator('#heat i[data-d]').nth(340).tap();
    await expect(page.locator('.heat-tip')).toHaveClass(/\bon\b/);
    await page.locator('.heat-wrap').evaluate(node => { node.scrollLeft -= 120; });
    await expect(page.locator('.heat-tip')).not.toHaveClass(/\bon\b/);
  });

  test('scrolling the page from the contact globe does not count as a tap', async ({ page }) => {
    await page.goto('/');
    const ripples = type => page.evaluate(eventType => {
      window.dispatchEvent(new Event('scroll')); /* starts the lazy interaction layer */
      const globe = document.querySelector('.cc>.gem.g-globe');
      const options = { bubbles: true, pointerId: 1, pointerType: 'touch' };
      globe.dispatchEvent(new PointerEvent('pointerdown', options));
      globe.dispatchEvent(new PointerEvent(eventType, options));
      return globe.querySelectorAll('.rip').length;
    }, type);
    expect(await ripples('pointercancel')).toBe(0);
    expect(await ripples('pointerup')).toBe(1);
  });
});
