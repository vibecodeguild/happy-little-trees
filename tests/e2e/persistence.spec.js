import { test, expect } from '@playwright/test';
import { getState, paintStroke, newBlank } from './helpers.js';

test.describe('save, load, duplicate', () => {
  test('a painting survives a full page reload and reopens for editing', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    await page.goto('/');

    // Build: premade scene + a personal stroke + a title.
    await page.getByTestId('btn-new').click();
    await page.getByTestId('new-scene-lakeside-retreat').click();
    await page.getByTestId('brush-fan').click();
    await paintStroke(page, [0.3, 0.85], [0.6, 0.9]);
    await page.getByTestId('title-input').fill('My Cabin Evening');
    await page.getByTestId('btn-save').click();
    await expect(page.getByTestId('toast').first()).toBeVisible();
    const savedState = await getState(page);

    // Reload the whole app — localStorage is the only memory.
    await page.reload();
    await page.getByTestId('nav-gallery').click();
    const card = page.getByTestId('gallery-card').filter({ hasText: 'My Cabin Evening' });
    await expect(card).toBeVisible();

    await card.getByTestId('card-open').click();
    await expect(page.getByTestId('canvas')).toBeVisible();
    const reopened = await getState(page);
    expect(reopened.name).toBe('My Cabin Evening');
    expect(reopened.itemCount).toBe(savedState.itemCount);
    expect(reopened.strokeCount).toBe(savedState.strokeCount);

    // ...and it's still editable.
    await paintStroke(page, [0.2, 0.3], [0.4, 0.3]);
    expect((await getState(page)).strokeCount).toBe(savedState.strokeCount + 1);
  });

  test('duplicating from the gallery creates an independent copy', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    await page.goto('/');
    await paintStroke(page);
    await page.getByTestId('title-input').fill('The Original');
    await page.getByTestId('btn-save').click();
    const originalCount = (await getState(page)).itemCount;

    await page.getByTestId('nav-gallery').click();
    await page.getByTestId('card-duplicate').click();
    await expect(page.getByTestId('gallery-card')).toHaveCount(2);
    const copyCard = page.getByTestId('gallery-card').filter({ hasText: 'The Original (copy)' });
    await expect(copyCard).toBeVisible();

    // Edit the copy heavily.
    await copyCard.getByTestId('card-open').click();
    await paintStroke(page, [0.2, 0.2], [0.8, 0.2]);
    await paintStroke(page, [0.2, 0.35], [0.8, 0.35]);
    await page.getByTestId('btn-save').click();
    expect((await getState(page)).itemCount).toBe(originalCount + 2);

    // The original is untouched.
    await page.getByTestId('nav-gallery').click();
    const original = page.locator(`[data-painting-name="The Original"]`);
    await original.getByTestId('card-open').click();
    expect((await getState(page)).itemCount).toBe(originalCount);
  });

  test('duplicate from the studio switches you onto the copy', async ({ page }) => {
    await page.goto('/');
    await paintStroke(page);
    await page.getByTestId('title-input').fill('Studio Dup');
    const before = (await getState(page)).paintingId;
    await page.getByTestId('btn-duplicate').click();
    const after = await getState(page);
    expect(after.paintingId).not.toBe(before);
    expect(after.name).toBe('Studio Dup (copy)');
  });

  test('deleting a painting removes it from the gallery', async ({ page }) => {
    page.on('dialog', (d) => d.accept());
    await page.goto('/');
    await paintStroke(page);
    await page.getByTestId('btn-save').click();
    await page.getByTestId('nav-gallery').click();
    await expect(page.getByTestId('gallery-card')).toHaveCount(1);
    await page.getByTestId('card-delete').click();
    await expect(page.getByTestId('gallery-empty')).toBeVisible();
  });

  test('starting new over unsaved work asks for confirmation', async ({ page }) => {
    let confirmed = 0;
    page.on('dialog', (d) => { confirmed++; d.accept(); });
    await page.goto('/');
    await paintStroke(page);
    await newBlank(page);
    expect(confirmed).toBe(1);
    expect((await getState(page)).itemCount).toBe(0);
  });
});
