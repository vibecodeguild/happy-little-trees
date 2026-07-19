import { test, expect } from '@playwright/test';
import { getState, paintStroke, samplePixel } from './helpers.js';
import { BRUSHES } from '../../src/core/brushes.js';

const CANVAS_BASE = [242, 238, 226]; // liquid white

test.describe('painting', () => {
  test('a brush stroke lays real paint on the canvas', async ({ page }) => {
    await page.goto('/');
    const before = await samplePixel(page, 800, 600);
    expect(before.slice(0, 3)).toEqual(CANVAS_BASE);

    await paintStroke(page, [0.3, 0.5], [0.7, 0.5]);

    const state = await getState(page);
    expect(state.strokeCount).toBe(1);
    expect(state.itemCount).toBe(1);
    const after = await samplePixel(page, 800, 600);
    expect(after.slice(0, 3)).not.toEqual(CANVAS_BASE); // pixels actually changed
    await expect(page.getByTestId('btn-undo')).toBeEnabled();
  });

  test('undo removes the stroke and restores the canvas; redo brings it back', async ({ page }) => {
    await page.goto('/');
    await paintStroke(page, [0.3, 0.5], [0.7, 0.5]);
    await page.getByTestId('btn-undo').click();
    let state = await getState(page);
    expect(state.strokeCount).toBe(0);
    const pixel = await samplePixel(page, 800, 600);
    expect(pixel.slice(0, 3)).toEqual(CANVAS_BASE);

    await page.getByTestId('btn-redo').click();
    state = await getState(page);
    expect(state.strokeCount).toBe(1);
    const redone = await samplePixel(page, 800, 600);
    expect(redone.slice(0, 3)).not.toEqual(CANVAS_BASE);
  });

  test('every brush paints without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    let strokes = 0;
    for (const brush of BRUSHES) {
      await page.getByTestId(`brush-${brush.id}`).click();
      const state = await getState(page);
      expect(state.brush).toBe(brush.id);
      await paintStroke(page, [0.2, 0.3 + strokes * 0.08], [0.8, 0.3 + strokes * 0.08], 8);
      strokes++;
      expect((await getState(page)).strokeCount).toBe(strokes);
    }
    expect(errors).toEqual([]);
  });

  test('a reloaded stroke replays identically (deterministic rendering)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('brush-fan').click(); // the most random-looking brush
    await paintStroke(page, [0.25, 0.4], [0.75, 0.6]);
    const liveData = await page.evaluate(() =>
      document.getElementById('paint-canvas').toDataURL());
    // Force a full re-render from the item list (what load-from-save does).
    const replayData = await page.evaluate(async () => {
      const { renderScene } = await import('/src/core/painting.js');
      const ctx = document.getElementById('paint-canvas').getContext('2d');
      renderScene(ctx, window.HLT.getState().items, 1600, 1200);
      return document.getElementById('paint-canvas').toDataURL();
    });
    expect(replayData).toBe(liveData);
  });

  test('keyboard shortcut Ctrl+Z undoes', async ({ page }) => {
    await page.goto('/');
    await paintStroke(page);
    await page.keyboard.press('Control+z');
    expect((await getState(page)).strokeCount).toBe(0);
  });
});
