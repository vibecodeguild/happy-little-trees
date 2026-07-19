// JPEG export with watermark, plus thumbnail generation.
import { renderScene } from './painting.js';
import { CANVAS_W, CANVAS_H, THUMB_W, THUMB_H, WATERMARK_TEXT } from './config.js';

export function renderToCanvas(items, w = CANVAS_W, h = CANVAS_H, doc = document) {
  const canvas = doc.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  renderScene(ctx, items, w, h);
  return canvas;
}

export function drawWatermark(ctx, w, h, text = WATERMARK_TEXT) {
  const fontSize = Math.round(h * 0.032);
  ctx.save();
  ctx.font = `600 ${fontSize}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  const label = `🎨 ${text}`;
  const x = w - fontSize * 0.75;
  const y = h - fontSize * 0.6;
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = fontSize * 0.25;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(label, x, y);
  ctx.restore();
}

/** Render a painting to a watermarked JPEG data URL, ready to share. */
export function exportJpegDataUrl(items, { w = CANVAS_W, h = CANVAS_H, quality = 0.92 } = {}) {
  const canvas = renderToCanvas(items, w, h);
  drawWatermark(canvas.getContext('2d'), w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Small JPEG thumbnail (no watermark — it's for in-app cards). */
export function makeThumb(items) {
  return renderToCanvas(items, THUMB_W, THUMB_H).toDataURL('image/jpeg', 0.7);
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const safeFilename = (name) =>
  `${(name || 'masterpiece').replace(/[^a-z0-9 _-]/gi, '').trim().replace(/\s+/g, '-').toLowerCase() || 'masterpiece'}.jpg`;
