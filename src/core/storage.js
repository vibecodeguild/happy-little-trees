// Persistence layer. Deliberately isolated behind a factory so the whole app
// talks to `store.*` — swap this file's backend for a REST client later and
// nothing else changes. Default backend is localStorage; unit tests inject a
// Map-based shim.
const KEYS = {
  paintings: 'hlt:paintings:v1',
  votes: 'hlt:votes:v1',
  submissions: 'hlt:submissions:v1',
  profile: 'hlt:profile:v1',
};

function memoryBackend() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

export function createStore(backend) {
  const be = backend || (typeof localStorage !== 'undefined' ? localStorage : memoryBackend());

  const read = (key, fallback) => {
    try {
      const raw = be.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      be.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false; // quota exceeded or storage unavailable
    }
  };

  return {
    // -------- paintings (the user's private gallery)
    listPaintings() {
      return read(KEYS.paintings, []).sort((a, b) => b.updatedAt - a.updatedAt);
    },
    getPainting(id) {
      return read(KEYS.paintings, []).find((p) => p.id === id) || null;
    },
    savePainting(painting, thumb) {
      const all = read(KEYS.paintings, []);
      const idx = all.findIndex((p) => p.id === painting.id);
      const record = { ...painting, updatedAt: Date.now(), thumb: thumb ?? all[idx]?.thumb };
      if (idx >= 0) all[idx] = record;
      else all.push(record);
      if (write(KEYS.paintings, all)) return record;
      // Quota fallback: drop thumbnails (they dominate size) and retry.
      if (write(KEYS.paintings, all.map((p) => ({ ...p, thumb: undefined })))) return record;
      return null;
    },
    deletePainting(id) {
      write(KEYS.paintings, read(KEYS.paintings, []).filter((p) => p.id !== id));
    },

    // -------- votes (this browser's thumbs, one per painting)
    getVote(paintingId) {
      return read(KEYS.votes, {})[paintingId] ?? 0;
    },
    setVote(paintingId, v) {
      const votes = read(KEYS.votes, {});
      if (votes[paintingId]) return false; // one vote per painting, no take-backs
      votes[paintingId] = v > 0 ? 1 : -1;
      write(KEYS.votes, votes);
      return true;
    },
    allVotes() {
      return read(KEYS.votes, {});
    },

    // -------- community submissions (snapshots of the user's paintings)
    listSubmissions() {
      return read(KEYS.submissions, []);
    },
    addSubmission(sub) {
      const subs = read(KEYS.submissions, []);
      subs.push(sub);
      if (write(KEYS.submissions, subs)) return sub;
      if (write(KEYS.submissions, subs.map((s) => ({ ...s, thumb: undefined })))) return sub;
      return null;
    },

    // -------- profile
    getProfile() {
      return read(KEYS.profile, { artist: '' });
    },
    setProfile(p) {
      write(KEYS.profile, p);
    },
  };
}
