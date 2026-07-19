// Bob Ross technique brushes. Every brush is a "stamp engine": the stroke
// path is walked at a fixed spacing and the engine stamps paint at each step.
// Strokes are replayed deterministically from their recorded points + seed,
// so a saved painting re-renders exactly as it was painted.
import { seededRng } from './rng.js';

export const BRUSHES = [
  {
    id: 'round', name: 'Round Brush', icon: '🖌️',
    tip: 'The all-rounder — solid, soft-edged color.',
    defaultSize: 34, spacing: 0.3,
  },
  {
    id: 'two-inch', name: '2" Brush', icon: '🧹',
    tip: 'Big soft washes. Perfect for skies and water.',
    defaultSize: 90, spacing: 0.25,
  },
  {
    id: 'fan', name: 'Fan Brush', icon: '🌿',
    tip: 'Tap gently for happy little foliage.',
    defaultSize: 48, spacing: 0.45,
  },
  {
    id: 'liner', name: 'Script Liner', icon: '✒️',
    tip: 'Thin lines — branches, birds, signatures.',
    defaultSize: 8, spacing: 0.12,
  },
  {
    id: 'knife', name: 'Palette Knife', icon: '🔪',
    tip: 'Scrape highlights onto mountains.',
    defaultSize: 46, spacing: 0.4,
  },
  {
    id: 'blender', name: 'Blender', icon: '🌫️',
    tip: 'Softly smudge what is already there. Two hairs and some air.',
    defaultSize: 60, spacing: 0.3,
  },
];

export const brushById = (id) => BRUSHES.find((b) => b.id === id);

function stampRound(ctx, x, y, size, color, alpha) {
  const r = size / 2;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.72, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function stampFlat(ctx, x, y, angle, size, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const w = size * 0.9, h = size * 0.32;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha * 0.35;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stampFan(ctx, x, y, angle, size, color, alpha, rng) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  const dabs = 9 + Math.floor(rng() * 5);
  for (let i = 0; i < dabs; i++) {
    const spread = (rng() - 0.5) * size;
    const along = (rng() - 0.5) * size * 0.5;
    const px = x + Math.cos(angle + Math.PI / 2) * spread + Math.cos(angle) * along;
    const py = y + Math.sin(angle + Math.PI / 2) * spread + Math.sin(angle) * along;
    const r = size * (0.05 + rng() * 0.08);
    ctx.globalAlpha = alpha * (0.5 + rng() * 0.5);
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.4, r, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function stampLiner(ctx, x, y, size, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1, size * 0.18), 0, Math.PI * 2);
  ctx.fill();
}

function stampKnife(ctx, x, y, angle, size, color, alpha, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const len = size * 1.5, th = size * 0.3;
  ctx.globalAlpha = alpha * 0.85;
  ctx.fillStyle = color;
  ctx.fillRect(-len / 2, -th / 2, len, th);
  // streaks: the knife drags thin gaps through the paint
  ctx.globalAlpha = alpha * 0.3;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const off = (rng() - 0.5) * th;
    ctx.beginPath();
    ctx.moveTo(-len / 2, off);
    ctx.lineTo(len / 2, off + (rng() - 0.5) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function stampBlender(ctx, x, y, size, alpha) {
  // Sample the color already on the canvas and re-lay it softly — a smudge.
  const px = Math.max(0, Math.min(ctx.canvas.width - 1, Math.round(x)));
  const py = Math.max(0, Math.min(ctx.canvas.height - 1, Math.round(y)));
  let d;
  try {
    d = ctx.getImageData(px, py, 1, 1).data;
  } catch {
    return;
  }
  const color = `rgb(${d[0]},${d[1]},${d[2]})`;
  stampRound(ctx, x, y, size, color, alpha * 0.22);
}

function stamp(ctx, brushId, x, y, angle, stroke, rng) {
  const { size, color, opacity } = stroke;
  switch (brushId) {
    case 'round': return stampRound(ctx, x, y, size, color, opacity);
    case 'two-inch': return stampFlat(ctx, x, y, angle, size, color, opacity);
    case 'fan': return stampFan(ctx, x, y, angle, size, color, opacity, rng);
    case 'liner': return stampLiner(ctx, x, y, size, color, opacity);
    case 'knife': return stampKnife(ctx, x, y, angle, size, color, opacity, rng);
    case 'blender': return stampBlender(ctx, x, y, size, opacity);
    default: return stampRound(ctx, x, y, size, color, opacity);
  }
}

/**
 * Incremental stroke painter. Used live while the pointer moves AND for
 * deterministic replay (feed all recorded points through addPoint).
 * Points are normalized (0..1); stamping happens in canvas pixels.
 */
export class StrokePainter {
  constructor(ctx, stroke, W, H) {
    this.ctx = ctx;
    this.stroke = stroke;
    this.W = W;
    this.H = H;
    this.rng = seededRng(stroke.seed);
    this.brush = brushById(stroke.brush) || BRUSHES[0];
    this.spacingPx = Math.max(1.5, stroke.size * this.brush.spacing);
    this.prev = null;
    this.sinceStamp = 0;
  }

  addPoint(nx, ny) {
    const x = nx * this.W, y = ny * this.H;
    const ctx = this.ctx;
    ctx.save();
    if (!this.prev) {
      stamp(ctx, this.stroke.brush, x, y, 0, this.stroke, this.rng);
      this.prev = { x, y };
      this.sinceStamp = 0;
      ctx.restore();
      return;
    }
    const dx = x - this.prev.x, dy = y - this.prev.y;
    const d = Math.hypot(dx, dy);
    if (d === 0) { ctx.restore(); return; }
    const angle = Math.atan2(dy, dx);
    let traveled = 0;
    while (this.sinceStamp + (d - traveled) >= this.spacingPx) {
      const need = this.spacingPx - this.sinceStamp;
      traveled += need;
      const t = traveled / d;
      stamp(ctx, this.stroke.brush, this.prev.x + dx * t, this.prev.y + dy * t, angle, this.stroke, this.rng);
      this.sinceStamp = 0;
    }
    this.sinceStamp += d - traveled;
    this.prev = { x, y };
    ctx.restore();
  }
}

/** Replay a full recorded stroke onto a context. */
export function drawStroke(ctx, stroke, W, H) {
  const painter = new StrokePainter(ctx, stroke, W, H);
  for (const [x, y] of stroke.points) painter.addPoint(x, y);
}
