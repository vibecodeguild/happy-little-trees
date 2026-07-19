import { describe, it, expect } from 'vitest';
import { createStore } from '../../src/core/storage.js';
import { createPainting, duplicatePainting, serializePainting, deserializePainting } from '../../src/core/painting.js';

const memBackend = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};

describe('painting model', () => {
  it('serializes and deserializes losslessly', () => {
    const p = createPainting({ name: 'Round Trip', items: [{ type: 'element', kind: 'sky', x: 0.5, y: 0.5, colors: { top: '#123456' } }] });
    const back = deserializePainting(serializePainting(p));
    expect(back).toEqual(p);
  });

  it('rejects unrecognized payloads', () => {
    expect(() => deserializePainting('{"v":99}')).toThrow();
    expect(() => deserializePainting('null')).toThrow();
  });

  it('duplicates as an independent copy', () => {
    const p = createPainting({ name: 'Original', items: [{ type: 'stroke', points: [[0.1, 0.1]] }] });
    const dup = duplicatePainting(p);
    expect(dup.id).not.toBe(p.id);
    expect(dup.name).toBe('Original (copy)');
    dup.items[0].points.push([0.9, 0.9]);
    expect(p.items[0].points).toHaveLength(1); // deep copy — original untouched
  });
});

describe('storage', () => {
  it('saves, lists, gets, and deletes paintings', () => {
    const store = createStore(memBackend());
    const p = createPainting({ name: 'Keeper' });
    const rec = store.savePainting(p, 'thumb-data');
    expect(rec).toBeTruthy();
    expect(store.listPaintings()).toHaveLength(1);
    expect(store.getPainting(p.id).name).toBe('Keeper');
    expect(store.getPainting(p.id).thumb).toBe('thumb-data');
    store.deletePainting(p.id);
    expect(store.listPaintings()).toHaveLength(0);
    expect(store.getPainting(p.id)).toBeNull();
  });

  it('updates in place rather than duplicating', () => {
    const store = createStore(memBackend());
    const p = createPainting({ name: 'V1' });
    store.savePainting(p);
    store.savePainting({ ...p, name: 'V2' });
    const all = store.listPaintings();
    expect(all).toHaveLength(1);
    expect(all[0].name).toBe('V2');
  });

  it('preserves the old thumbnail when saving without one', () => {
    const store = createStore(memBackend());
    const p = createPainting({ name: 'Thumby' });
    store.savePainting(p, 'first-thumb');
    store.savePainting({ ...p, name: 'Thumby 2' });
    expect(store.getPainting(p.id).thumb).toBe('first-thumb');
  });

  it('lists newest-updated first', async () => {
    const store = createStore(memBackend());
    const a = createPainting({ name: 'Older' });
    const b = createPainting({ name: 'Newer' });
    store.savePainting(a);
    await new Promise((r) => setTimeout(r, 5));
    store.savePainting(b);
    expect(store.listPaintings()[0].name).toBe('Newer');
  });

  it('survives a quota-exceeded backend by dropping thumbnails', () => {
    const inner = memBackend();
    let failNext = false;
    const flaky = {
      getItem: inner.getItem,
      setItem: (k, v) => {
        if (failNext && v.includes('BIGTHUMB')) throw new Error('QuotaExceeded');
        inner.setItem(k, v);
      },
      removeItem: inner.removeItem,
    };
    const store = createStore(flaky);
    failNext = true;
    const rec = store.savePainting(createPainting({ name: 'Big' }), 'BIGTHUMB');
    expect(rec).toBeTruthy(); // saved anyway, minus the thumbnail
    expect(store.listPaintings()[0].thumb).toBeUndefined();
  });

  it('remembers the artist profile', () => {
    const store = createStore(memBackend());
    expect(store.getProfile().artist).toBe('');
    store.setProfile({ artist: 'Happy Painter' });
    expect(store.getProfile().artist).toBe('Happy Painter');
  });

  it('recovers gracefully from corrupted JSON', () => {
    const be = memBackend();
    be.setItem('hlt:paintings:v1', '{corrupted!!!');
    const store = createStore(be);
    expect(store.listPaintings()).toEqual([]);
  });
});
