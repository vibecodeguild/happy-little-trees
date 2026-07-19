// Premade scene elements. Each element is parametric: position, scale, flip,
// color slots, and a seed for organic jitter. Rendering is pure — same
// element, same pixels — so paintings reproduce exactly on reload.
import { seededRng } from './rng.js';
import { hexToRgb, rgbToHex } from './colors.js';

// Lighten/darken helper for automatic shading from a single user-picked color.
export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return rgbToHex([f(r), f(g), f(b)]);
}

const px = (el, env) => ({ x: el.x * env.W, y: el.y * env.H });

function softBlob(ctx, x, y, rx, ry, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  g.addColorStop(0, color);
  g.addColorStop(0.7, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- elements

const sky = {
  name: 'Sky', icon: '🌤️', category: 'backdrop',
  colorSlots: [
    { key: 'top', label: 'Upper sky', default: '#7fb2dd' },
    { key: 'horizon', label: 'Horizon glow', default: '#f3ecd7' },
  ],
  defaults: { x: 0.5, y: 0.5, scale: 1 },
  extent: () => ({ x0: 0, y0: 0, x1: 1, y1: 1 }),
  render(ctx, el, env) {
    const g = ctx.createLinearGradient(0, 0, 0, env.H);
    g.addColorStop(0, el.colors.top);
    g.addColorStop(0.75, el.colors.horizon);
    g.addColorStop(1, el.colors.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, env.W, env.H);
  },
};

const celestial = {
  name: 'Sun / Moon', icon: '🌞', category: 'backdrop',
  colorSlots: [
    { key: 'disk', label: 'Disk', default: '#fdf6c9' },
    { key: 'glow', label: 'Glow', default: '#ffe08a' },
  ],
  defaults: { x: 0.75, y: 0.2, scale: 1 },
  extent(el) {
    const r = 0.075 * el.scale;
    return { x0: el.x - r, y0: el.y - r * 1.33, x1: el.x + r, y1: el.y + r * 1.33 };
  },
  render(ctx, el, env) {
    const { x, y } = px(el, env);
    const r = 0.055 * env.W * el.scale;
    softBlob(ctx, x, y, r * 2.6, r * 2.6, el.colors.glow, 0.45);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, el.colors.disk);
    g.addColorStop(1, shade(el.colors.disk, -0.12));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },
};

const cloud = {
  name: 'Cloud', icon: '☁️', category: 'backdrop',
  colorSlots: [
    { key: 'body', label: 'Cloud', default: '#ffffff' },
    { key: 'shadow', label: 'Underside', default: '#c9d4e2' },
  ],
  defaults: { x: 0.35, y: 0.18, scale: 1 },
  extent(el) {
    const w = 0.16 * el.scale, h = 0.07 * el.scale;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y + h };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const w = 0.13 * env.W * el.scale;
    const puffs = 5 + Math.floor(rng() * 3);
    for (let i = 0; i < puffs; i++) {
      const ox = (rng() - 0.5) * w * 1.7;
      const oy = (rng() - 0.5) * w * 0.35;
      const r = w * (0.3 + rng() * 0.3);
      softBlob(ctx, x + ox, y + oy + r * 0.28, r, r * 0.5, el.colors.shadow, 0.8);
      softBlob(ctx, x + ox, y + oy, r, r * 0.62, el.colors.body, 0.95);
    }
  },
};

const mountain = {
  name: 'Mountain', icon: '⛰️', category: 'landscape',
  colorSlots: [
    { key: 'rock', label: 'Rock', default: '#5c6480' },
    { key: 'snow', label: 'Snow cap', default: '#f7f8fc' },
  ],
  defaults: { x: 0.5, y: 0.55, scale: 1 },
  extent(el) {
    const w = 0.3 * el.scale, h = 0.34 * el.scale;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const dir = el.flip ? -1 : 1;
    const w = 0.3 * env.W * el.scale;
    const h = 0.34 * env.H * el.scale;
    const peakX = x + dir * w * 0.08, peakY = y - h;

    // Jagged silhouette from left base over the peak to right base.
    const ridge = [[x - w, y]];
    const upSteps = 6, downSteps = 7;
    for (let i = 1; i < upSteps; i++) {
      const t = i / upSteps;
      ridge.push([
        x - w + (peakX - (x - w)) * t + (rng() - 0.5) * w * 0.08,
        y + (peakY - y) * (t * t * 0.35 + t * 0.65) + (rng() - 0.5) * h * 0.05,
      ]);
    }
    ridge.push([peakX, peakY]);
    for (let i = 1; i <= downSteps; i++) {
      const t = i / downSteps;
      ridge.push([
        peakX + (x + w - peakX) * t + (i < downSteps ? (rng() - 0.5) * w * 0.08 : 0),
        i < downSteps
          ? peakY + (y - peakY) * (t * 0.6 + t * t * 0.4) + (rng() - 0.5) * h * 0.06
          : y,
      ]);
    }

    ctx.fillStyle = el.colors.rock;
    ctx.beginPath();
    ctx.moveTo(ridge[0][0], ridge[0][1]);
    for (const [rx, ry] of ridge.slice(1)) ctx.lineTo(rx, ry);
    ctx.closePath();
    ctx.fill();

    // Shadow side (away from the light).
    ctx.fillStyle = shade(el.colors.rock, -0.35);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(x - dir * w, y);
    ctx.lineTo(peakX - dir * w * 0.05, y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Snow: knife-scraped facets tumbling from the peak, sunlit side bright.
    const snowDepth = h * 0.45;
    ctx.fillStyle = el.colors.snow;
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const sy = peakY + t * snowDepth;
      const sw = w * 0.05 + t * w * 0.22;
      ctx.globalAlpha = 1 - t * 0.55;
      ctx.beginPath();
      ctx.moveTo(peakX + dir * (rng() - 0.3) * sw * 0.4, sy);
      ctx.lineTo(peakX + dir * sw, sy + snowDepth / 7 + rng() * h * 0.03);
      ctx.lineTo(peakX + dir * sw * 0.2, sy + snowDepth / 5);
      ctx.closePath();
      ctx.fill();
    }
    // A dimmer dusting on the shadow side.
    ctx.fillStyle = shade(el.colors.snow, -0.25);
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      const sy = peakY + t * snowDepth * 0.8;
      const sw = w * 0.04 + t * w * 0.13;
      ctx.globalAlpha = 0.7 - t * 0.45;
      ctx.beginPath();
      ctx.moveTo(peakX, sy);
      ctx.lineTo(peakX - dir * sw, sy + snowDepth / 6 + rng() * h * 0.03);
      ctx.lineTo(peakX - dir * sw * 0.3, sy + snowDepth / 4.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
};

const hills = {
  name: 'Rolling Hill', icon: '🏞️', category: 'landscape',
  colorSlots: [
    { key: 'grass', label: 'Grass', default: '#7d9a58' },
  ],
  defaults: { x: 0.5, y: 0.68, scale: 1 },
  extent(el) {
    const w = 0.45 * el.scale, h = 0.14 * el.scale;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y + h * 0.6 };
  },
  render(ctx, el, env) {
    const { x, y } = px(el, env);
    const w = 0.45 * env.W * el.scale;
    const h = 0.13 * env.H * el.scale;
    const g = ctx.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, shade(el.colors.grass, 0.25));
    g.addColorStop(1, shade(el.colors.grass, -0.2));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.3, w, h, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x - w, y + h);
    ctx.closePath();
    ctx.fill();
  },
};

const meadow = {
  name: 'Meadow', icon: '🌾', category: 'landscape',
  colorSlots: [
    { key: 'grass', label: 'Grass', default: '#6f8f4c' },
    { key: 'light', label: 'Sunlit blades', default: '#a9bd6d' },
  ],
  defaults: { x: 0.5, y: 0.78, scale: 1 },
  extent(el) {
    return { x0: 0, y0: el.y, x1: 1, y1: 1 };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const top = el.y * env.H;
    const g = ctx.createLinearGradient(0, top, 0, env.H);
    g.addColorStop(0, shade(el.colors.grass, 0.1));
    g.addColorStop(1, shade(el.colors.grass, -0.3));
    ctx.fillStyle = g;
    ctx.fillRect(0, top, env.W, env.H - top);
    // Grass blades, denser and taller toward the viewer.
    for (let i = 0; i < 700; i++) {
      const bx = rng() * env.W;
      const by = top + Math.pow(rng(), 0.7) * (env.H - top);
      const depth = (by - top) / Math.max(1, env.H - top);
      const len = (3 + depth * 14) * el.scale;
      ctx.strokeStyle = rng() < 0.35 ? el.colors.light : shade(el.colors.grass, (rng() - 0.6) * 0.4);
      ctx.globalAlpha = 0.35 + depth * 0.4;
      ctx.lineWidth = 1 + depth * 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + (rng() - 0.5) * 4, by - len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
};

const lake = {
  name: 'Lake', icon: '🏔️', category: 'water',
  colorSlots: [
    { key: 'water', label: 'Water', default: '#7ba7c9' },
    { key: 'sparkle', label: 'Reflections', default: '#eaf4fa' },
  ],
  defaults: { x: 0.5, y: 0.62, scale: 1 },
  extent(el) {
    return { x0: 0, y0: el.y, x1: 1, y1: Math.min(1, el.y + 0.2 * el.scale) };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const top = el.y * env.H;
    const h = 0.2 * env.H * el.scale;
    const g = ctx.createLinearGradient(0, top, 0, top + h);
    g.addColorStop(0, shade(el.colors.water, 0.18));
    g.addColorStop(1, shade(el.colors.water, -0.25));
    ctx.fillStyle = g;
    ctx.fillRect(0, top, env.W, h);
    // Horizontal shimmer — "just let it happen".
    ctx.strokeStyle = el.colors.sparkle;
    for (let i = 0; i < 46; i++) {
      const ly = top + rng() * h;
      const lx = rng() * env.W;
      const len = 20 + rng() * 130 * ((ly - top) / h + 0.3);
      ctx.globalAlpha = 0.12 + rng() * 0.3;
      ctx.lineWidth = 1 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + len, ly);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
};

const river = {
  name: 'River', icon: '🐟', category: 'water',
  colorSlots: [
    { key: 'water', label: 'Water', default: '#7ba7c9' },
    { key: 'sparkle', label: 'Highlights', default: '#e8f3f9' },
  ],
  defaults: { x: 0.5, y: 0.6, scale: 1 },
  extent(el) {
    const w = 0.22 * el.scale;
    return { x0: el.x - w, y0: el.y, x1: el.x + w, y1: 1 };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const dir = el.flip ? -1 : 1;
    const { x } = px(el, env);
    const top = el.y * env.H;
    const wTop = 0.014 * env.W * el.scale;
    const wBot = 0.2 * env.W * el.scale;
    const bend = dir * 0.12 * env.W * el.scale;

    const leftEdge = [
      [x - wTop, top],
      [x - wTop * 3 + bend, top + (env.H - top) * 0.45],
      [x - wBot + bend * 0.3, env.H],
    ];
    const rightEdge = [
      [x + wBot + bend * 0.3, env.H],
      [x + wTop * 3 + bend, top + (env.H - top) * 0.5],
      [x + wTop, top],
    ];
    const g = ctx.createLinearGradient(0, top, 0, env.H);
    g.addColorStop(0, shade(el.colors.water, 0.25));
    g.addColorStop(1, shade(el.colors.water, -0.2));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(leftEdge[0][0], leftEdge[0][1]);
    ctx.quadraticCurveTo(leftEdge[1][0], leftEdge[1][1], leftEdge[2][0], leftEdge[2][1]);
    ctx.lineTo(rightEdge[0][0], rightEdge[0][1]);
    ctx.quadraticCurveTo(rightEdge[1][0], rightEdge[1][1], rightEdge[2][0], rightEdge[2][1]);
    ctx.closePath();
    ctx.fill();
    // Sparkle down the center line.
    ctx.strokeStyle = el.colors.sparkle;
    for (let i = 0; i < 26; i++) {
      const t = rng();
      const cy = top + t * (env.H - top);
      const cw = wTop + (wBot - wTop) * t;
      const cx = x + bend * 4 * t * (1 - t) + (rng() - 0.5) * cw;
      ctx.globalAlpha = 0.15 + rng() * 0.35;
      ctx.lineWidth = 1 + t * 2;
      ctx.beginPath();
      ctx.moveTo(cx - cw * 0.3, cy);
      ctx.lineTo(cx + cw * 0.3, cy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
};

const evergreen = {
  name: 'Evergreen', icon: '🌲', category: 'trees',
  colorSlots: [
    { key: 'foliage', label: 'Foliage', default: '#2f4f3a' },
    { key: 'highlight', label: 'Highlight', default: '#6b9b62' },
    { key: 'trunk', label: 'Trunk', default: '#4a3527' },
  ],
  defaults: { x: 0.3, y: 0.8, scale: 1 },
  extent(el) {
    const h = 0.3 * el.scale, w = h * 0.42;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const dir = el.flip ? -1 : 1;
    const h = 0.3 * env.H * el.scale;
    const w = h * 0.42;
    // Trunk
    ctx.strokeStyle = el.colors.trunk;
    ctx.lineWidth = Math.max(2, w * 0.09);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - h * 0.92);
    ctx.stroke();
    // Boughs: rows of downward-sweeping dabs, narrower toward the top.
    const rows = 13;
    for (let i = rows; i >= 1; i--) {
      const t = i / rows; // 1 at bottom
      const rowY = y - h * (1 - t) - h * 0.06;
      const rowW = w * (0.15 + t * 0.85);
      const dabs = 4 + Math.floor(t * 9);
      for (let dch = 0; dch < dabs; dch++) {
        const off = (dch / (dabs - 1 || 1) - 0.5) * 2 * rowW;
        const dy = Math.abs(off / rowW) * h * 0.045 + (rng() - 0.5) * h * 0.02;
        const r = rowW * (0.16 + rng() * 0.12);
        ctx.fillStyle = shade(el.colors.foliage, (rng() - 0.7) * 0.25);
        ctx.beginPath();
        ctx.ellipse(x + off, rowY + dy, r, r * 0.55, off / rowW * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // highlight dabs on the lit side
      for (let dch = 0; dch < 2 + Math.floor(t * 3); dch++) {
        const off = dir * rowW * (0.15 + rng() * 0.75);
        const r = rowW * (0.1 + rng() * 0.08);
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = shade(el.colors.highlight, (rng() - 0.5) * 0.2);
        ctx.beginPath();
        ctx.ellipse(x + off, rowY + (rng() - 0.4) * h * 0.02, r, r * 0.5, 0.3 * dir, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    // Tip
    ctx.fillStyle = el.colors.foliage;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - w * 0.1, y - h * 0.9);
    ctx.lineTo(x + w * 0.1, y - h * 0.9);
    ctx.closePath();
    ctx.fill();
  },
};

const leafyTree = {
  name: 'Happy Little Tree', icon: '🌳', category: 'trees',
  colorSlots: [
    { key: 'foliage', label: 'Foliage', default: '#4c7a3f' },
    { key: 'light', label: 'Sunlit leaves', default: '#8bb45e' },
    { key: 'trunk', label: 'Trunk', default: '#5b4232' },
  ],
  defaults: { x: 0.7, y: 0.8, scale: 1 },
  extent(el) {
    const h = 0.26 * el.scale, w = h * 0.62;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const dir = el.flip ? -1 : 1;
    const h = 0.26 * env.H * el.scale;
    const w = h * 0.62;
    // Trunk with a couple of limbs.
    ctx.strokeStyle = el.colors.trunk;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, w * 0.13);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dir * w * 0.05, y - h * 0.35, x, y - h * 0.55);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, w * 0.06);
    for (const [ang, len] of [[-0.7, 0.3], [0.6, 0.26]]) {
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.42);
      ctx.lineTo(x + Math.sin(ang) * w * len * 2, y - h * 0.42 - Math.cos(ang) * h * len);
      ctx.stroke();
    }
    // Canopy: clustered crowns, dark base then sunlit tops.
    const crowns = 7 + Math.floor(rng() * 4);
    const centers = [];
    for (let i = 0; i < crowns; i++) {
      const a = rng() * Math.PI * 2;
      const rr = rng() * 0.55;
      centers.push([
        x + Math.cos(a) * w * rr,
        y - h * 0.62 - Math.sin(a) * h * 0.22 * rr - rng() * h * 0.12,
        w * (0.24 + rng() * 0.18),
      ]);
    }
    for (const [cx, cy, r] of centers) {
      softBlob(ctx, cx, cy + r * 0.15, r * 1.1, r, shade(el.colors.foliage, -0.25), 0.9);
    }
    for (const [cx, cy, r] of centers) {
      softBlob(ctx, cx, cy, r, r * 0.9, el.colors.foliage, 0.95);
    }
    for (const [cx, cy, r] of centers) {
      softBlob(ctx, cx - dir * r * 0.25, cy - r * 0.3, r * 0.62, r * 0.5, el.colors.light, 0.85);
    }
  },
};

const deadTree = {
  name: 'Spooky Tree', icon: '🥀', category: 'trees',
  colorSlots: [
    { key: 'wood', label: 'Wood', default: '#2b2622' },
  ],
  defaults: { x: 0.5, y: 0.82, scale: 1 },
  extent(el) {
    const h = 0.3 * el.scale, w = h * 0.55;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const h = 0.3 * env.H * el.scale;
    ctx.strokeStyle = el.colors.wood;
    ctx.lineCap = 'round';
    const branch = (bx, by, angle, len, width, depth) => {
      if (depth > 4 || len < h * 0.03) return;
      const ex = bx + Math.cos(angle) * len;
      const ey = by + Math.sin(angle) * len;
      ctx.lineWidth = Math.max(1, width);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      // gnarled: midpoint kink
      const mx = (bx + ex) / 2 + (rng() - 0.5) * len * 0.3;
      const my = (by + ey) / 2 + (rng() - 0.5) * len * 0.3;
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      const kids = depth === 0 ? 3 : 2;
      for (let i = 0; i < kids; i++) {
        branch(ex, ey, angle + (rng() - 0.5) * 1.6, len * (0.55 + rng() * 0.2), width * 0.55, depth + 1);
      }
    };
    branch(x, y, -Math.PI / 2 + (el.flip ? 0.15 : -0.15), h * 0.42, h * 0.055, 0);
  },
};

const bush = {
  name: 'Happy Bush', icon: '🌿', category: 'trees',
  colorSlots: [
    { key: 'foliage', label: 'Foliage', default: '#3f6b35' },
    { key: 'light', label: 'Highlight', default: '#729c49' },
  ],
  defaults: { x: 0.5, y: 0.85, scale: 1 },
  extent(el) {
    const w = 0.09 * el.scale, h = 0.07 * el.scale;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y + 0.01 };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const dir = el.flip ? -1 : 1;
    const w = 0.08 * env.W * el.scale;
    for (let i = 0; i < 7; i++) {
      const ox = (rng() - 0.5) * w * 1.6;
      const r = w * (0.3 + rng() * 0.25);
      softBlob(ctx, x + ox, y - r * 0.5 - rng() * w * 0.2, r, r * 0.8, shade(el.colors.foliage, (rng() - 0.75) * 0.3), 0.95);
    }
    for (let i = 0; i < 5; i++) {
      const ox = dir * (rng() * w * 0.9) - dir * w * 0.2;
      const r = w * (0.16 + rng() * 0.15);
      softBlob(ctx, x + ox, y - w * 0.45 - rng() * w * 0.3, r, r * 0.7, el.colors.light, 0.8);
    }
  },
};

const cabin = {
  name: 'Cozy Cabin', icon: '🛖', category: 'landscape',
  colorSlots: [
    { key: 'wall', label: 'Walls', default: '#6e5138' },
    { key: 'roof', label: 'Roof', default: '#3c322a' },
    { key: 'window', label: 'Window light', default: '#ffd98a' },
  ],
  defaults: { x: 0.5, y: 0.75, scale: 1 },
  extent(el) {
    const w = 0.1 * el.scale, h = 0.13 * el.scale;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y };
  },
  render(ctx, el, env) {
    const { x, y } = px(el, env);
    const dir = el.flip ? -1 : 1;
    const w = 0.09 * env.W * el.scale;
    const h = 0.08 * env.H * el.scale;
    ctx.save();
    if (dir === -1) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
    // Side wall (shadowed) and front wall.
    ctx.fillStyle = shade(el.colors.wall, -0.35);
    ctx.fillRect(x - w, y - h, w * 0.85, h);
    ctx.fillStyle = el.colors.wall;
    ctx.fillRect(x - w * 0.15, y - h, w * 1.15, h);
    // Log lines
    ctx.strokeStyle = shade(el.colors.wall, -0.5);
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x - w, y - h + (h / 5) * i);
      ctx.lineTo(x + w, y - h + (h / 5) * i);
      ctx.stroke();
    }
    // Roof
    ctx.fillStyle = el.colors.roof;
    ctx.beginPath();
    ctx.moveTo(x - w * 1.15, y - h);
    ctx.lineTo(x - w * 0.15, y - h * 1.75);
    ctx.lineTo(x + w * 1.15, y - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(el.colors.roof, 0.15);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.15, y - h * 1.75);
    ctx.lineTo(x + w * 1.15, y - h);
    ctx.lineTo(x + w * 0.85, y - h);
    ctx.lineTo(x - w * 0.2, y - h * 1.6);
    ctx.closePath();
    ctx.fill();
    // Door + glowing window
    ctx.fillStyle = shade(el.colors.wall, -0.6);
    ctx.fillRect(x + w * 0.45, y - h * 0.62, w * 0.28, h * 0.62);
    softBlob(ctx, x + w * 0.05, y - h * 0.5, w * 0.3, w * 0.3, el.colors.window, 0.5);
    ctx.fillStyle = el.colors.window;
    ctx.fillRect(x - w * 0.08, y - h * 0.62, w * 0.26, h * 0.3);
    ctx.strokeStyle = shade(el.colors.wall, -0.6);
    ctx.strokeRect(x - w * 0.08, y - h * 0.62, w * 0.26, h * 0.3);
    ctx.restore();
  },
};

const birds = {
  name: 'Distant Birds', icon: '🐦', category: 'backdrop',
  colorSlots: [
    { key: 'ink', label: 'Birds', default: '#3a3a3a' },
  ],
  defaults: { x: 0.5, y: 0.22, scale: 1 },
  extent(el) {
    const w = 0.08 * el.scale, h = 0.05 * el.scale;
    return { x0: el.x - w, y0: el.y - h, x1: el.x + w, y1: el.y + h };
  },
  render(ctx, el, env) {
    const rng = seededRng(el.seed);
    const { x, y } = px(el, env);
    const s = 0.05 * env.W * el.scale;
    ctx.strokeStyle = el.colors.ink;
    ctx.lineCap = 'round';
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const bx = x + (rng() - 0.5) * s * 2.4;
      const by = y + (rng() - 0.5) * s * 1.6;
      const bw = s * (0.14 + rng() * 0.12);
      ctx.lineWidth = Math.max(1.2, bw * 0.16);
      ctx.beginPath();
      ctx.moveTo(bx - bw, by);
      ctx.quadraticCurveTo(bx - bw * 0.5, by - bw * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + bw * 0.5, by - bw * 0.7, bx + bw, by);
      ctx.stroke();
    }
  },
};

export const ELEMENTS = {
  sky, celestial, cloud, birds,
  mountain, hills, meadow, cabin,
  lake, river,
  evergreen, leafyTree, deadTree, bush,
};

export const elementKinds = () => Object.keys(ELEMENTS);

let elementCounter = 0;

/** Create a new element instance of a kind with default params. */
export function createElement(kind, overrides = {}) {
  const def = ELEMENTS[kind];
  if (!def) throw new Error(`Unknown element kind: ${kind}`);
  const colors = {};
  for (const slot of def.colorSlots) colors[slot.key] = slot.default;
  return {
    type: 'element',
    id: `el-${Date.now().toString(36)}-${elementCounter++}`,
    kind,
    x: def.defaults.x,
    y: def.defaults.y,
    scale: def.defaults.scale,
    flip: false,
    seed: Math.floor(Math.random() * 2 ** 31),
    ...overrides,
    colors: { ...colors, ...(overrides.colors || {}) },
  };
}

/** Hit-test: topmost element whose extent contains the normalized point. */
export function hitTest(items, nx, ny) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.type !== 'element') continue;
    const def = ELEMENTS[it.kind];
    if (!def) continue;
    const e = def.extent(it);
    if (nx >= e.x0 && nx <= e.x1 && ny >= e.y0 && ny <= e.y1) return it;
  }
  return null;
}
