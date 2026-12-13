import { expect, test } from '@playwright/test';

test.describe('Secret Stocking PWA / Mini App smoke checks', () => {
  test('renders Cute Christmas splash screen outside Telegram without crashing or faking auth', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Secret Stocking' })).toBeVisible();
    await expect(page.getByText('A Little Gift. A Big Feeling.')).toBeVisible();
    await expect(page.getByText(/Открой через Telegram/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Попробовать снова/i })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('does not expose /admin panel when manually navigating to /admin without Telegram admin auth', async ({
    page,
  }) => {
    await page.goto('/admin');
    await expect(page.getByText(/Открой через Telegram/i)).toBeVisible();
    await expect(page.getByText(/Панель администратора/i)).not.toBeVisible();
  });

  test('allows vertical page scrolling up and down on compact mobile viewports', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 320 });
    await page.goto('/');
    await expect(page.getByText(/Открой через Telegram/i)).toBeVisible();

    const scrollStatsBefore = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
      bodyScrollHeight: document.body.scrollHeight,
      htmlOverflowY: getComputedStyle(document.documentElement).overflowY,
      bodyOverflowY: getComputedStyle(document.body).overflowY,
    }));

    expect(scrollStatsBefore.scrollHeight).toBeGreaterThan(scrollStatsBefore.innerHeight);

    await page.mouse.move(180, 160);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(150);
    const scrolledDown = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop || document.body.scrollTop);
    expect(scrolledDown, JSON.stringify(scrollStatsBefore)).toBeGreaterThan(0);

    await page.mouse.wheel(0, -400);
    await page.waitForTimeout(150);
    const scrolledUp = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop || document.body.scrollTop);
    expect(scrolledUp).toBeLessThan(scrolledDown);
  });
});
