import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { paintStroke } from './helpers.js';

test.describe('JPG export with watermark', () => {
  test('export downloads a real JPEG named after the painting', async ({ page }) => {
    await page.goto('/');
    await paintStroke(page);
    await page.getByTestId('title-input').fill('Share Me Please');

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('btn-export').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('share-me-please.jpg');
    const path = await download.path();
    const bytes = readFileSync(path);
    expect(bytes.length).toBeGreaterThan(10_000);
    // JPEG magic number: FF D8 FF
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1]).toBe(0xd8);
    expect(bytes[2]).toBe(0xff);
  });

  test('the watermark is visibly stamped in the bottom-right corner', async ({ page }) => {
    await page.goto('/');
    // Spooky Hollow has a dark bottom-right — the white watermark must pop.
    await page.getByTestId('btn-new').click();
    await page.getByTestId('new-scene-spooky-hollow').click();

    const { withMark, withoutMark } = await page.evaluate(async () => {
      const { exportJpegDataUrl, renderToCanvas } = await import('/src/core/export.js');
      const items = window.HLT.getState().items;

      const countLight = async (dataUrl) => {
        const img = new Image();
        img.src = dataUrl;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const cx = c.getContext('2d');
        cx.drawImage(img, 0, 0);
        const region = cx.getImageData(
          Math.floor(img.width * 0.68), Math.floor(img.height * 0.92),
          Math.floor(img.width * 0.31), Math.floor(img.height * 0.075)
        );
        let light = 0;
        for (let i = 0; i < region.data.length; i += 4) {
          if (region.data[i] > 185 && region.data[i + 1] > 185 && region.data[i + 2] > 185) light++;
        }
        return light;
      };

      return {
        withMark: await countLight(exportJpegDataUrl(items)),
        withoutMark: await countLight(renderToCanvas(items).toDataURL('image/jpeg', 0.92)),
      };
    });

    expect(withMark).toBeGreaterThan(150);          // watermark text is there
    expect(withoutMark).toBeLessThan(withMark / 5); // and it wasn't just the scenery
  });

  test('the watermark reads VibeCodeGuild (config constant)', async ({ page }) => {
    await page.goto('/');
    const text = await page.evaluate(async () => {
      const { WATERMARK_TEXT } = await import('/src/core/config.js');
      return WATERMARK_TEXT;
    });
    expect(text).toBe('VibeCodeGuild');
  });
});
