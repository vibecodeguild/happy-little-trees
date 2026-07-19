import { test, expect } from '@playwright/test';
import { getState, clickCanvas } from './helpers.js';

test.describe('premade elements', () => {
  test('placing an evergreen adds an editable element', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('element-evergreen').click();
    await clickCanvas(page, 0.5, 0.75);
    const state = await getState(page);
    expect(state.elementCount).toBe(1);
    expect(state.selectedItem.kind).toBe('evergreen');
    expect(state.selectedItem.x).toBeCloseTo(0.5, 1);
    expect(state.tool).toBe('select'); // auto-switch for immediate editing
    await expect(page.getByTestId('inspector-size')).toBeVisible();
  });

  test('inspector resizes, recolors, flips, and varies an element', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('element-mountain').click();
    await clickCanvas(page, 0.5, 0.5);

    // resize
    await page.getByTestId('inspector-size').evaluate((el) => {
      el.value = '2.0';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    let state = await getState(page);
    expect(state.selectedItem.scale).toBe(2);

    // recolor the rock
    await page.getByTestId('inspector-color-rock').evaluate((el) => {
      el.value = '#aa2244';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    state = await getState(page);
    expect(state.selectedItem.colors.rock).toBe('#aa2244');

    // flip
    await page.getByTestId('inspector-flip').click();
    state = await getState(page);
    expect(state.selectedItem.flip).toBe(true);

    // vary (reseed)
    const oldSeed = state.selectedItem.seed;
    await page.getByTestId('inspector-shuffle').click();
    state = await getState(page);
    expect(state.selectedItem.seed).not.toBe(oldSeed);
  });

  test('dragging moves an element', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('element-cabin').click();
    await clickCanvas(page, 0.3, 0.6);
    const before = (await getState(page)).selectedItem;

    const box = await page.getByTestId('canvas').boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.75, { steps: 8 });
    await page.mouse.up();

    const after = (await getState(page)).selectedItem;
    expect(after.x).toBeGreaterThan(before.x + 0.2);
    expect(after.y).toBeGreaterThan(before.y + 0.1);
  });

  test('element duplicate, z-order, and delete', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('element-leafyTree').click();
    await clickCanvas(page, 0.4, 0.7);
    await page.getByTestId('inspector-duplicate').click();
    let state = await getState(page);
    expect(state.elementCount).toBe(2);

    // move the copy back in z-order
    await page.getByTestId('inspector-back').click();
    state = await getState(page);
    expect(state.items[0].id).toBe(state.selectedId);

    await page.getByTestId('inspector-delete').click();
    state = await getState(page);
    expect(state.elementCount).toBe(1);
    expect(state.selectedId).toBeNull();
  });

  test('premade scene loads with all its elements, each still editable', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('btn-new').click();
    await page.getByTestId('new-scene-mountain-majesty').click();
    let state = await getState(page);
    expect(state.name).toBe('Mountain Majesty');
    expect(state.elementCount).toBe(12);

    // click the big mountain and edit it — premades are real elements
    await page.getByTestId('tool-pointer').click();
    await clickCanvas(page, 0.38, 0.45);
    state = await getState(page);
    expect(state.selectedItem).toBeTruthy();
    expect(['mountain', 'sky', 'cloud']).toContain(state.selectedItem.kind);
  });

  test('every theme offers a premade scene in the New dialog', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('btn-new').click();
    for (const id of ['mountain-majesty', 'silent-snowfall', 'spooky-hollow', 'synthwave-ridge', 'golden-valley']) {
      await expect(page.getByTestId(`new-scene-${id}`)).toBeVisible();
    }
    await expect(page.getByTestId('new-blank')).toBeVisible();
  });

  test('holiday scene actually loads (Halloween)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('btn-new').click();
    await page.getByTestId('new-scene-spooky-hollow').click();
    const state = await getState(page);
    expect(state.name).toBe('Spooky Hollow');
    expect(state.items.some((i) => i.kind === 'deadTree')).toBe(true);
  });
});
