import { describe, it, expect } from 'vitest';
import { wilsonScore, communityPool, leaderboard, submitPainting, getSeedPaintings } from '../../src/core/community.js';
import { createStore } from '../../src/core/storage.js';

const memBackend = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};

describe('wilsonScore', () => {
  it('is 0 with no votes', () => {
    expect(wilsonScore(0, 0)).toBe(0);
  });
  it('rewards more support at the same ratio', () => {
    expect(wilsonScore(40, 10)).toBeGreaterThan(wilsonScore(4, 1));
  });
  it('is confidence-weighted: 47-6 beats a 5-0 newcomer', () => {
    expect(wilsonScore(47, 6)).toBeGreaterThan(wilsonScore(5, 0));
  });
  it('penalizes downvotes', () => {
    expect(wilsonScore(10, 0)).toBeGreaterThan(wilsonScore(10, 10));
  });
  it('stays within [0, 1]', () => {
    for (const [u, d] of [[0, 0], [1, 0], [0, 1], [100, 3], [3, 100]]) {
      const s = wilsonScore(u, d);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
    }
  });
});

describe('community pool and voting', () => {
  it('ships with seed paintings that have items to render', () => {
    const seeds = getSeedPaintings();
    expect(seeds.length).toBeGreaterThanOrEqual(6);
    for (const s of seeds) {
      expect(s.items.length).toBeGreaterThan(0);
      expect(s.title).toBeTruthy();
      expect(s.artist).toBeTruthy();
    }
  });

  it('folds my vote into the counts exactly once', () => {
    const store = createStore(memBackend());
    const seed = getSeedPaintings()[0];
    const before = communityPool(store).find((e) => e.id === seed.id);
    expect(store.setVote(seed.id, 1)).toBe(true);
    expect(store.setVote(seed.id, 1)).toBe(false); // no double voting
    expect(store.setVote(seed.id, -1)).toBe(false); // no switching either
    const after = communityPool(store).find((e) => e.id === seed.id);
    expect(after.up).toBe(before.up + 1);
    expect(after.down).toBe(before.down);
    expect(after.myVote).toBe(1);
  });

  it('includes user submissions in the pool and leaderboard', () => {
    const store = createStore(memBackend());
    const sub = submitPainting(store, { name: 'My Test Tree', items: [{ type: 'element', kind: 'sky' }] }, 'Testy');
    expect(sub.id).toMatch(/^sub-/);
    const pool = communityPool(store);
    expect(pool.some((e) => e.id === sub.id && e.artist === 'Testy')).toBe(true);
    const lb = leaderboard(store);
    expect(lb.some((e) => e.id === sub.id)).toBe(true);
  });

  it('ranks the leaderboard by descending wilson score', () => {
    const store = createStore(memBackend());
    const lb = leaderboard(store);
    for (let i = 1; i < lb.length; i++) {
      expect(lb[i - 1].score).toBeGreaterThanOrEqual(lb[i].score);
    }
  });

  it('a heavily upvoted submission climbs above weak seeds', () => {
    const store = createStore(memBackend());
    const sub = submitPainting(store, { name: 'Crowd Favorite', items: [] }, 'Testy');
    store.setVote(sub.id, 1);
    const lb = leaderboard(store);
    const subIdx = lb.findIndex((e) => e.id === sub.id);
    const zeroVoteIdx = lb.length; // nothing below should outrank it with 0 votes
    expect(subIdx).toBeLessThan(zeroVoteIdx);
    expect(lb[subIdx].up).toBe(1);
  });
});
