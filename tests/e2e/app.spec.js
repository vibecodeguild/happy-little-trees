import { test, expect } from '@playwright/test';

test.describe('app shell', () => {
  test('loads the studio by default with all panels', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Happy Little Trees/);
    await expect(page.getByTestId('canvas')).toBeVisible();
    await expect(page.getByTestId('brush-round')).toBeVisible();
    await expect(page.getByTestId('well-titanium-white')).toBeVisible();
    await expect(page.getByTestId('inspector')).toBeVisible();
    const state = await page.evaluate(() => window.HLT.getState());
    expect(state.itemCount).toBe(0);
    expect(state.tool).toBe('paint');
  });

  test('navigates between all four views', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-gallery').click();
    await expect(page.getByRole('heading', { name: /My Gallery/ })).toBeVisible();
    await page.getByTestId('nav-judge').click();
    await expect(page.getByRole('heading', { name: /Hot or Not/ })).toBeVisible();
    await page.getByTestId('nav-leaderboard').click();
    await expect(page.getByRole('heading', { name: /Leaderboard/ })).toBeVisible();
    await page.getByTestId('nav-studio').click();
    await expect(page.getByTestId('canvas')).toBeVisible();
  });

  test('deep links straight to the leaderboard', async ({ page }) => {
    await page.goto('/#leaderboard');
    await expect(page.getByTestId('lb-table')).toBeVisible();
    await expect(page.getByTestId('lb-row').first()).toBeVisible();
  });

  test('gallery shows a friendly empty state before any saves', async ({ page }) => {
    await page.goto('/#gallery');
    await expect(page.getByTestId('gallery-empty')).toBeVisible();
  });
});
