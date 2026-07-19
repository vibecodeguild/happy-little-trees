// The painting model. A painting is an ordered list of items — parametric
// elements and recorded brush strokes — rendered bottom-to-top. Because every
// item is deterministic, the item list IS the painting: it serializes to a
// few KB of JSON and re-renders identically anywhere.
import { ELEMENTS } from './elements.js';
import { drawStroke } from './brushes.js';
import { CANVAS_W, CANVAS_H } from './config.js';

export const CANVAS_BASE = '#f2eee2'; // fresh liquid-white canvas

export function createPainting({ name = 'Untitled Masterpiece', items = [] } = {}) {
  const now = Date.now();
  return {
    v: 1,
    id: `p-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    name,
    createdAt: now,
    updatedAt: now,
    items,
  };
}

export function renderScene(ctx, items, W = CANVAS_W, H = CANVAS_H) {
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = CANVAS_BASE;
  ctx.fillRect(0, 0, W, H);
  const env = { W, H };
  for (const item of items) {
    ctx.save();
    if (item.type === 'element') {
      const def = ELEMENTS[item.kind];
      if (def) def.render(ctx, item, env);
    } else if (item.type === 'stroke') {
      drawStroke(ctx, item, W, H);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function serializePainting(p) {
  return JSON.stringify(p);
}

export function deserializePainting(json) {
  const p = typeof json === 'string' ? JSON.parse(json) : json;
  if (!p || p.v !== 1 || !Array.isArray(p.items)) {
    throw new Error('Unrecognized painting format');
  }
  return p;
}

/** Deep-copy a painting as a new, independently editable work. */
export function duplicatePainting(p, name) {
  const copy = deserializePainting(serializePainting(p));
  const now = Date.now();
  copy.id = `p-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  copy.name = name || `${p.name} (copy)`;
  copy.createdAt = now;
  copy.updatedAt = now;
  return copy;
}
