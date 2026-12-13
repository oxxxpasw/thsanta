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
});
