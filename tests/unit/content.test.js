// Integrity tests for content registries: elements, scenes, recipes, brushes,
// encouragement. These catch the "renamed a kind, forgot a scene" class of bug.
import { describe, it, expect } from 'vitest';
import { ELEMENTS, createElement, hitTest } from '../../src/core/elements.js';
import { PREMADE_SCENES, THEMES, THEME_SWATCHES } from '../../src/core/scenes.js';
import { RECIPES, mixRecipe } from '../../src/core/recipes.js';
import { BRUSHES, brushById } from '../../src/core/brushes.js';
import { PAINTS, paintById } from '../../src/core/colors.js';
import { encouragement, ENCOURAGEMENT_EVENTS } from '../../src/core/encouragement.js';

const HEX = /^#[0-9a-fA-F]{6}$/;

describe('element registry', () => {
  it('every element has render, extent, icon, and valid default colors', () => {
    for (const [kind, def] of Object.entries(ELEMENTS)) {
      expect(typeof def.render, kind).toBe('function');
      expect(typeof def.extent, kind).toBe('function');
      expect(def.name, kind).toBeTruthy();
      expect(def.icon, kind).toBeTruthy();
      for (const slot of def.colorSlots) {
        expect(slot.default, `${kind}.${slot.key}`).toMatch(HEX);
      }
      const el = createElement(kind);
      const e = def.extent(el);
      expect(e.x1, kind).toBeGreaterThan(e.x0);
      expect(e.y1, kind).toBeGreaterThan(e.y0);
    }
  });

  it('createElement applies overrides and fills default colors', () => {
    const el = createElement('evergreen', { x: 0.25, seed: 42, colors: { foliage: '#111111' } });
    expect(el.x).toBe(0.25);
    expect(el.seed).toBe(42);
    expect(el.colors.foliage).toBe('#111111');
    expect(el.colors.trunk).toMatch(HEX); // untouched slots keep defaults
  });

  it('createElement rejects unknown kinds', () => {
    expect(() => createElement('flamingo')).toThrow();
  });

  it('hitTest finds the topmost element and respects z-order', () => {
    const bottom = createElement('evergreen', { x: 0.5, y: 0.8, seed: 1 });
    const top = createElement('evergreen', { x: 0.5, y: 0.8, seed: 2 });
    expect(hitTest([bottom, top], 0.5, 0.7).id).toBe(top.id);
    expect(hitTest([bottom, top], 0.05, 0.05)).toBeNull();
  });
});

describe('premade scenes', () => {
  it('every scene builds valid elements with known kinds and sane coordinates', () => {
    for (const scene of PREMADE_SCENES) {
      const items = scene.build();
      expect(items.length, scene.id).toBeGreaterThan(2);
      for (const item of items) {
        expect(item.type).toBe('element');
        expect(ELEMENTS[item.kind], `${scene.id} uses unknown kind ${item.kind}`).toBeTruthy();
        expect(item.x).toBeGreaterThanOrEqual(0);
        expect(item.x).toBeLessThanOrEqual(1);
        expect(item.y).toBeGreaterThanOrEqual(0);
        expect(item.y).toBeLessThanOrEqual(1);
        for (const hex of Object.values(item.colors)) expect(hex, scene.id).toMatch(HEX);
      }
    }
  });

  it('builds are deterministic (fixed seeds)', () => {
    for (const scene of PREMADE_SCENES) {
      const a = scene.build().map(({ id, ...rest }) => rest);
      const b = scene.build().map(({ id, ...rest }) => rest);
      expect(a, scene.id).toEqual(b);
    }
  });

  it('every theme has at least one scene and a swatch set', () => {
    for (const theme of THEMES) {
      expect(PREMADE_SCENES.some((s) => s.theme === theme.id), theme.id).toBe(true);
      expect(THEME_SWATCHES[theme.id]?.length, theme.id).toBeGreaterThanOrEqual(6);
      for (const hex of THEME_SWATCHES[theme.id]) expect(hex).toMatch(HEX);
    }
  });

  it('scenes only reference themes that exist', () => {
    const ids = new Set(THEMES.map((t) => t.id));
    for (const s of PREMADE_SCENES) expect(ids.has(s.theme), s.id).toBe(true);
  });
});

describe('recipes', () => {
  it('every recipe references real paints and mixes to a valid color', () => {
    for (const r of RECIPES) {
      for (const part of r.parts) {
        expect(paintById(part.paint), `${r.id} → ${part.paint}`).toBeTruthy();
        expect(part.parts).toBeGreaterThan(0);
      }
      expect(mixRecipe(r).hex).toMatch(HEX);
    }
  });
});

describe('brushes', () => {
  it('every brush has an id, name, sane defaults, and spacing', () => {
    expect(BRUSHES.length).toBeGreaterThanOrEqual(5);
    for (const b of BRUSHES) {
      expect(b.defaultSize).toBeGreaterThan(0);
      expect(b.spacing).toBeGreaterThan(0);
      expect(brushById(b.id)).toBe(b);
    }
  });
});

describe('encouragement', () => {
  it('speaks kindly for every known event and stays quiet otherwise', () => {
    for (const event of ENCOURAGEMENT_EVENTS) {
      expect(typeof encouragement(event)).toBe('string');
      expect(encouragement(event).length).toBeGreaterThan(10);
    }
    expect(encouragement('nonsense-event')).toBeNull();
  });
});

describe('paint wells', () => {
  it('all 13 paints resolve by id', () => {
    for (const p of PAINTS) expect(paintById(p.id)).toBe(p);
  });
});
