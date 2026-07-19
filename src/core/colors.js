// Color engine: RYB (red-yellow-blue) pigment mixing.
//
// Painters think in RYB, not RGB — blue + yellow must make green, red + yellow
// must make orange. We model each paint as a point in a unit RYB cube and
// convert to display RGB via trilinear interpolation between hand-tuned corner
// colors (Gossett & Chen, "Paint Inspired Color Mixing and Compositing").
// Mixing paints = weighted average in RYB space, then convert once for display.

export const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  const c = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

// RYB cube corners → RGB (0..1). Order: [r][y][b].
const CORNERS = [
  [ // r = 0
    [ // y = 0
      [1.0, 1.0, 1.0],       // white  (0,0,0)
      [0.163, 0.373, 0.6],   // blue   (0,0,1)
    ],
    [ // y = 1
      [1.0, 1.0, 0.0],       // yellow (0,1,0)
      [0.0, 0.66, 0.2],      // green  (0,1,1)
    ],
  ],
  [ // r = 1
    [ // y = 0
      [1.0, 0.0, 0.0],       // red    (1,0,0)
      [0.5, 0.0, 0.5],       // purple (1,0,1)
    ],
    [ // y = 1
      [1.0, 0.5, 0.0],       // orange (1,1,0)
      [0.12, 0.1, 0.08],     // black  (1,1,1)
    ],
  ],
];

const lerp = (a, b, t) => a + (b - a) * t;

/** Convert an RYB triple (0..1 each) to an RGB triple (0..255 each). */
export function rybToRgb([r, y, b]) {
  r = clamp01(r); y = clamp01(y); b = clamp01(b);
  const out = [];
  for (let i = 0; i < 3; i++) {
    const c00 = lerp(CORNERS[0][0][0][i], CORNERS[1][0][0][i], r);
    const c01 = lerp(CORNERS[0][0][1][i], CORNERS[1][0][1][i], r);
    const c10 = lerp(CORNERS[0][1][0][i], CORNERS[1][1][0][i], r);
    const c11 = lerp(CORNERS[0][1][1][i], CORNERS[1][1][1][i], r);
    const c0 = lerp(c00, c10, y);
    const c1 = lerp(c01, c11, y);
    out.push(lerp(c0, c1, b) * 255);
  }
  return out;
}

export const rybToHex = (ryb) => rgbToHex(rybToRgb(ryb));

/**
 * Mix a list of paint parts. Each part: { ryb: [r,y,b], parts: number }.
 * Returns { ryb, hex }. Mixing is a weighted average in RYB space —
 * matching how adding more of a pigment pulls the mix toward it.
 */
export function mixPaints(entries) {
  const total = entries.reduce((s, e) => s + e.parts, 0);
  if (!total) return { ryb: [0, 0, 0], hex: rybToHex([0, 0, 0]) };
  const ryb = [0, 1, 2].map((i) =>
    entries.reduce((s, e) => s + e.ryb[i] * e.parts, 0) / total
  );
  return { ryb, hex: rybToHex(ryb) };
}

// Bob Ross's classic oil palette, expressed as RYB pigment coordinates.
// Display hex is derived from the same coordinates so what you see in the
// well is exactly what enters the mix.
export const PAINTS = [
  { id: 'titanium-white', name: 'Titanium White', ryb: [0.0, 0.0, 0.0] },
  { id: 'cadmium-yellow', name: 'Cadmium Yellow', ryb: [0.02, 0.95, 0.0] },
  { id: 'indian-yellow', name: 'Indian Yellow', ryb: [0.22, 0.95, 0.0] },
  { id: 'yellow-ochre', name: 'Yellow Ochre', ryb: [0.35, 0.78, 0.12] },
  { id: 'bright-red', name: 'Bright Red', ryb: [0.95, 0.28, 0.0] },
  { id: 'alizarin-crimson', name: 'Alizarin Crimson', ryb: [0.92, 0.05, 0.32] },
  { id: 'phthalo-blue', name: 'Phthalo Blue', ryb: [0.05, 0.06, 0.95] },
  { id: 'prussian-blue', name: 'Prussian Blue', ryb: [0.3, 0.18, 0.95] },
  { id: 'phthalo-green', name: 'Phthalo Green', ryb: [0.05, 0.62, 0.85] },
  { id: 'sap-green', name: 'Sap Green', ryb: [0.32, 0.78, 0.62] },
  { id: 'dark-sienna', name: 'Dark Sienna', ryb: [0.85, 0.62, 0.42] },
  { id: 'van-dyke-brown', name: 'Van Dyke Brown', ryb: [0.78, 0.72, 0.58] },
  { id: 'midnight-black', name: 'Midnight Black', ryb: [0.95, 0.9, 0.88] },
].map((p) => ({ ...p, hex: rybToHex(p.ryb) }));

export const paintById = (id) => PAINTS.find((p) => p.id === id);
