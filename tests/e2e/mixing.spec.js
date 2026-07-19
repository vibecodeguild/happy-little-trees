import { test, expect } from '@playwright/test';
import { getState } from './helpers.js';
import { mixPaints, paintById, hexToRgb } from '../../src/core/colors.js';
import { RECIPES, mixRecipe } from '../../src/core/recipes.js';
import { THEME_SWATCHES } from '../../src/core/scenes.js';

test.describe('paint mixing', () => {
  test('tapping one well gives the pure paint', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('well-phthalo-blue').click();
    expect((await getState(page)).color).toBe(paintById('phthalo-blue').hex);
  });

  test('blue + yellow mixes to green in the tray (RYB, like real paint)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('well-phthalo-blue').click();
    await page.getByTestId('well-cadmium-yellow').click();

    const expected = mixPaints([
      { ryb: paintById('phthalo-blue').ryb, parts: 1 },
      { ryb: paintById('cadmium-yellow').ryb, parts: 1 },
    ]).hex;
    const state = await getState(page);
    expect(state.color).toBe(expected);
    const [r, g, b] = hexToRgb(state.color);
    expect(g).toBeGreaterThan(r); // genuinely green
    expect(g).toBeGreaterThan(b);

    await expect(page.getByTestId('mix-chip-phthalo-blue')).toContainText('×1');
    await expect(page.getByTestId('mix-chip-cadmium-yellow')).toContainText('×1');
    await expect(page.getByTestId('mix-result')).toBeVisible();
  });

  test('repeat taps add parts and shift the mix', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('well-phthalo-blue').click();
    await page.getByTestId('well-cadmium-yellow').click();
    await page.getByTestId('well-cadmium-yellow').click();
    const expected = mixPaints([
      { ryb: paintById('phthalo-blue').ryb, parts: 1 },
      { ryb: paintById('cadmium-yellow').ryb, parts: 2 },
    ]).hex;
    expect((await getState(page)).color).toBe(expected);
    await expect(page.getByTestId('mix-chip-cadmium-yellow')).toContainText('×2');
  });

  test('wiping the palette clears the tray', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('well-bright-red').click();
    await page.getByTestId('mix-clear').click();
    await expect(page.getByTestId('mix-tray')).toContainText('Tap paint wells');
  });

  test('every recipe loads its tray and produces its advertised color', async ({ page }) => {
    await page.goto('/');
    for (const recipe of RECIPES) {
      await page.getByTestId(`recipe-${recipe.id}`).click();
      expect((await getState(page)).color).toBe(mixRecipe(recipe).hex);
    }
  });

  test('theme swatches offer quick colors per theme', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('theme-select').selectOption('vaporwave');
    const hex = THEME_SWATCHES.vaporwave[0];
    await page.getByTestId(`swatch-${hex.slice(1)}`).click();
    expect((await getState(page)).color).toBe(hex);
  });
});
