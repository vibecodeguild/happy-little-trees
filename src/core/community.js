// Community gallery, Hot-or-Not voting, and leaderboard ranking.
//
// Ships with seeded paintings so the community is alive on first load.
// User votes and submissions persist locally; the whole module reads/writes
// through the storage layer, so a future real backend slots in cleanly.
import { PREMADE_SCENES } from './scenes.js';
import { createElement } from './elements.js';

// Seed paintings: scene variations from fictional artists, with baseline
// vote counts so the leaderboard has texture from day one.
function buildSeeds() {
  const scenes = Object.fromEntries(PREMADE_SCENES.map((s) => [s.id, s]));
  const variant = (sceneId, extras = []) => [...scenes[sceneId].build(), ...extras];
  return [
    {
      id: 'seed-majestic', title: 'Almighty Mountain', artist: 'Peapod the Squirrel',
      up: 47, down: 6, items: variant('mountain-majesty', [
        createElement('birds', { x: 0.55, y: 0.16, seed: 201 }),
      ]),
    },
    {
      id: 'seed-cabin', title: 'Grandpa\'s Cabin', artist: 'Marge from Ohio',
      up: 38, down: 9, items: variant('lakeside-retreat'),
    },
    {
      id: 'seed-meadow', title: 'Sunday Afternoon', artist: 'A Very Relaxed Beaver',
      up: 21, down: 11, items: variant('rolling-meadow', [
        createElement('bush', { x: 0.85, y: 0.86, seed: 202 }),
      ]),
    },
    {
      id: 'seed-snow', title: 'Cocoa Weather', artist: 'Tundra Ted',
      up: 44, down: 4, items: variant('silent-snowfall'),
    },
    {
      id: 'seed-spooky', title: 'The Devil\'s Backyard', artist: 'Countess Paintula',
      up: 29, down: 14, items: variant('spooky-hollow', [
        createElement('deadTree', { x: 0.5, y: 0.98, scale: 1.6, seed: 203 }),
      ]),
    },
    {
      id: 'seed-vapor', title: 'M O U N T A I N W A V E', artist: 'DJ Van Dyke Brown',
      up: 33, down: 18, items: variant('synthwave-ridge'),
    },
    {
      id: 'seed-autumn', title: 'October Called', artist: 'Flannel Frank',
      up: 26, down: 5, items: variant('golden-valley'),
    },
    {
      id: 'seed-minimal', title: 'my first tree pls be nice', artist: 'TotallyNotBob',
      up: 52, down: 2, items: [
        createElement('sky', { seed: 204 }),
        createElement('meadow', { y: 0.75, seed: 205 }),
        createElement('evergreen', { x: 0.5, y: 0.9, scale: 1.4, seed: 206 }),
      ],
    },
  ];
}

let seedCache = null;
export function getSeedPaintings() {
  if (!seedCache) seedCache = buildSeeds();
  return seedCache;
}

/**
 * Wilson score lower bound (95%): ranks by how confident we are the painting
 * is genuinely liked. A 5-0 newcomer doesn't leapfrog a battle-tested 47-6,
 * and a painting with zero votes ranks below anything with support.
 */
export function wilsonScore(up, down) {
  const n = up + down;
  if (n === 0) return 0;
  const z = 1.96;
  const p = up / n;
  return (
    (p + (z * z) / (2 * n) - z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) /
    (1 + (z * z) / n)
  );
}

/**
 * Build the full community pool: seeds + user submissions, with this
 * browser's votes folded into the counts.
 */
export function communityPool(store) {
  const votes = store.allVotes();
  const entries = [
    ...getSeedPaintings(),
    ...store.listSubmissions().map((s) => ({ ...s, up: s.up ?? 0, down: s.down ?? 0 })),
  ];
  return entries.map((e) => {
    const v = votes[e.id] ?? 0;
    return {
      ...e,
      up: e.up + (v === 1 ? 1 : 0),
      down: e.down + (v === -1 ? 1 : 0),
      myVote: v,
    };
  });
}

/** Leaderboard: community pool ranked by Wilson score, net votes as tiebreak. */
export function leaderboard(store) {
  return communityPool(store)
    .map((e) => ({ ...e, score: wilsonScore(e.up, e.down) }))
    .sort((a, b) => b.score - a.score || (b.up - b.down) - (a.up - a.down));
}

/** Snapshot a painting into the community as a submission. */
export function submitPainting(store, painting, artist) {
  const sub = {
    id: `sub-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    title: painting.name,
    artist: artist || 'Anonymous Painter',
    items: JSON.parse(JSON.stringify(painting.items)),
    submittedAt: Date.now(),
    up: 0,
    down: 0,
  };
  return store.addSubmission(sub);
}
