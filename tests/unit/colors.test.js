import { describe, it, expect } from 'vitest';
import { rybToRgb, rybToHex, mixPaints, hexToRgb, rgbToHex, PAINTS, paintById } from '../../src/core/colors.js';

describe('hex utilities', () => {
  it('round-trips hex → rgb → hex', () => {
    for (const hex of ['#000000', '#ffffff', '#7fb2dd', '#2f4f3a']) {
      expect(rgbToHex(hexToRgb(hex))).toBe(hex);
    }
  });
  it('expands 3-digit hex', () => {
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
  });
});

describe('RYB → RGB conversion', () => {
  it('maps no pigment (0,0,0) to white', () => {
    expect(rybToRgb([0, 0, 0]).map(Math.round)).toEqual([255, 255, 255]);
  });
  it('maps pure red pigment to red', () => {
    const [r, g, b] = rybToRgb([1, 0, 0]);
    expect(r).toBeGreaterThan(250);
    expect(g).toBeLessThan(5);
    expect(b).toBeLessThan(5);
  });
  it('maps pure yellow pigment to yellow', () => {
    const [r, g, b] = rybToRgb([0, 1, 0]);
    expect(r).toBeGreaterThan(250);
    expect(g).toBeGreaterThan(250);
    expect(b).toBeLessThan(5);
  });
  it('clamps out-of-range inputs', () => {
    expect(rybToRgb([-1, 2, 0.5])).toEqual(rybToRgb([0, 1, 0.5]));
  });
});

describe('paint mixing (the Bob Ross rules)', () => {
  const mix2 = (a, b) => mixPaints([
    { ryb: paintById(a).ryb, parts: 1 },
    { ryb: paintById(b).ryb, parts: 1 },
  ]);

  it('blue + yellow makes green, not gray', () => {
    const { hex } = mix2('phthalo-blue', 'cadmium-yellow');
    const [r, g, b] = hexToRgb(hex);
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
  });

  it('red + yellow makes orange', () => {
    const { hex } = mix2('bright-red', 'cadmium-yellow');
    const [r, g, b] = hexToRgb(hex);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });

  it('red + blue makes purple', () => {
    const { hex } = mix2('alizarin-crimson', 'phthalo-blue');
    const [r, g, b] = hexToRgb(hex);
    expect(r).toBeGreaterThan(g);
    expect(b).toBeGreaterThan(g);
  });

  it('adding white lightens the mix', () => {
    const dark = mixPaints([{ ryb: paintById('prussian-blue').ryb, parts: 1 }]);
    const light = mixPaints([
      { ryb: paintById('prussian-blue').ryb, parts: 1 },
      { ryb: paintById('titanium-white').ryb, parts: 2 },
    ]);
    const sum = (hex) => hexToRgb(hex).reduce((a, v) => a + v, 0);
    expect(sum(light.hex)).toBeGreaterThan(sum(dark.hex));
  });

  it('more parts pull the mix harder toward that paint', () => {
    const even = mixPaints([
      { ryb: paintById('phthalo-blue').ryb, parts: 1 },
      { ryb: paintById('cadmium-yellow').ryb, parts: 1 },
    ]);
    const yellowHeavy = mixPaints([
      { ryb: paintById('phthalo-blue').ryb, parts: 1 },
      { ryb: paintById('cadmium-yellow').ryb, parts: 3 },
    ]);
    expect(yellowHeavy.ryb[1]).toBeGreaterThan(even.ryb[1]);
    expect(yellowHeavy.ryb[2]).toBeLessThan(even.ryb[2]);
  });

  it('an empty tray mixes to white (clean palette)', () => {
    expect(mixPaints([]).hex).toBe(rybToHex([0, 0, 0]));
  });
});

describe('the Bob Ross palette', () => {
  it('has 13 paints with unique ids and valid hex', () => {
    expect(PAINTS).toHaveLength(13);
    const ids = new Set(PAINTS.map((p) => p.id));
    expect(ids.size).toBe(13);
    for (const p of PAINTS) {
      expect(p.hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(p.ryb).toHaveLength(3);
    }
  });
  it('titanium white displays as white, phthalo blue as blue', () => {
    expect(hexToRgb(paintById('titanium-white').hex).every((v) => v > 250)).toBe(true);
    const [r, g, b] = hexToRgb(paintById('phthalo-blue').hex);
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
  });
});
