// App bootstrap: wires the store, studio, and views together with a tiny
// hash router. Also exposes window.HLT for the automated test suite.
import { createStore } from './core/storage.js';
import { createStudio } from './ui/studio.js';
import { renderGallery } from './ui/gallery.js';
import { renderJudge } from './ui/judge.js';
import { renderLeaderboard } from './ui/leaderboard.js';

const store = createStore();
const studio = createStudio({ store });

const views = {
  studio: document.getElementById('view-studio'),
  gallery: document.getElementById('view-gallery'),
  judge: document.getElementById('view-judge'),
  leaderboard: document.getElementById('view-leaderboard'),
};

studio.mount(views.studio);

function currentView() {
  const name = (location.hash || '#studio').slice(1);
  return views[name] ? name : 'studio';
}

function showView() {
  const name = currentView();
  for (const [key, el] of Object.entries(views)) {
    el.classList.toggle('hidden', key !== name);
  }
  document.querySelectorAll('.nav-btn').forEach((b) =>
    b.classList.toggle('active', b.dataset.view === name)
  );
  // Dynamic views re-render on entry so they always reflect fresh data.
  if (name === 'gallery') {
    renderGallery(views.gallery, {
      store,
      onOpen: (painting) => {
        studio.openPainting(painting);
        location.hash = '#studio';
      },
    });
  } else if (name === 'judge') {
    renderJudge(views.judge, { store });
  } else if (name === 'leaderboard') {
    renderLeaderboard(views.leaderboard, { store });
  }
}

document.querySelectorAll('.nav-btn').forEach((b) => {
  b.addEventListener('click', () => { location.hash = `#${b.dataset.view}`; });
});
window.addEventListener('hashchange', showView);
showView();

// Test/debug surface — read-only view into app state.
window.HLT = {
  store,
  studio,
  getState: () => studio.getState(),
  view: currentView,
};
