// Shared helpers for the E2E suite.
export const getState = (page) => page.evaluate(() => window.HLT.getState());

/** Drag the mouse across the canvas to paint a stroke. */
export async function paintStroke(page, from = [0.3, 0.4], to = [0.7, 0.6], steps = 12) {
  await page.getByTestId('canvas').waitFor({ state: 'visible' });
  const box = await page.getByTestId('canvas').boundingBox();
  const pt = ([nx, ny]) => [box.x + box.width * nx, box.y + box.height * ny];
  const [x0, y0] = pt(from);
  const [x1, y1] = pt(to);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
  }
  await page.mouse.up();
}

/** Click a normalized position on the canvas. */
export async function clickCanvas(page, nx, ny) {
  await page.getByTestId('canvas').waitFor({ state: 'visible' });
  const box = await page.getByTestId('canvas').boundingBox();
  await page.mouse.click(box.x + box.width * nx, box.y + box.height * ny);
}

/** Sample one canvas pixel (canvas coordinates are 1600x1200). */
export function samplePixel(page, x, y) {
  return page.evaluate(([px, py]) => {
    const ctx = document.getElementById('paint-canvas').getContext('2d');
    return [...ctx.getImageData(px, py, 1, 1).data];
  }, [x, y]);
}

/** Start a fresh blank painting via the New modal. */
export async function newBlank(page) {
  await page.getByTestId('btn-new').click();
  await page.getByTestId('new-blank').click();
}
