// Hot or Not — flip through community paintings and judge with your thumbs.
// No scores for making art; but art shown to the world meets the world's thumbs.
import { h, toast } from './dom.js';
import { communityPool } from '../core/community.js';
import { renderToCanvas } from '../core/export.js';
import { encouragement } from '../core/encouragement.js';

export function renderJudge(root, { store }) {
  root.innerHTML = '';
  root.append(
    h('h2', { class: 'view-heading' }, '🔥 Hot or Not'),
    h('p', { class: 'view-sub' }, 'Quick — first impressions only. Every vote shapes the leaderboard.')
  );

  // Unjudged paintings first, then the ones you've already seen.
  const pool = communityPool(store);
  const queue = [...pool.filter((p) => p.myVote === 0), ...pool.filter((p) => p.myVote !== 0)];
  const judgedCount = () => queue.filter((p) => p.myVote !== 0).length;

  const stage = h('div', { class: 'judge-stage' });
  root.append(stage);
  let index = 0;

  function show() {
    stage.innerHTML = '';
    if (!queue.length) {
      stage.append(h('div', { class: 'empty-state' }, 'The community gallery is empty. That should be impossible — how strange.'));
      return;
    }
    if (index >= queue.length) {
      stage.append(
        h('div', { class: 'empty-state', 'data-testid': 'judge-done' },
          h('p', {}, `That's every painting — you judged ${judgedCount()} of ${queue.length}. The leaderboard thanks you.`),
          h('p', { style: 'margin-top:12px' },
            h('button', { class: 'tb-btn primary', 'data-testid': 'judge-restart', onclick: () => { index = 0; show(); } }, '↺ Browse again'))
        )
      );
      return;
    }

    const entry = queue[index];
    const voted = entry.myVote !== 0;
    const canvas = renderToCanvas(entry.items, 800, 600);
    const tally = h('span', { class: 'judge-tally', 'data-testid': 'judge-tally', style: voted ? '' : 'visibility:hidden' },
      `👍 ${entry.up}   👎 ${entry.down}`);

    const card = h('div', { class: 'judge-card', 'data-testid': 'judge-card', dataset: { entryId: entry.id } },
      canvas,
      h('div', { class: 'card-body' },
        h('div', {},
          h('div', { class: 'lb-title', 'data-testid': 'judge-title' }, entry.title),
          h('div', { class: 'lb-artist' }, `by ${entry.artist}`)
        ),
        tally
      )
    );

    const advance = (cls) => {
      if (cls) card.classList.add(cls);
      setTimeout(() => { index++; show(); }, cls ? 300 : 0);
    };
    const vote = (v) => {
      if (!store.setVote(entry.id, v)) return;
      entry.myVote = v;
      if (v === 1) entry.up++; else entry.down++;
      tally.textContent = `👍 ${entry.up}   👎 ${entry.down}`;
      tally.style.visibility = 'visible';
      upBtn.disabled = downBtn.disabled = true;
      toast(encouragement('vote'));
      advance(v === 1 ? 'vote-up' : 'vote-down');
    };

    const upBtn = h('button', { class: 'judge-btn up', 'data-testid': 'judge-up', title: 'Happy little painting', onclick: () => vote(1) }, '👍');
    const downBtn = h('button', { class: 'judge-btn down', 'data-testid': 'judge-down', title: 'Even trees have bad days', onclick: () => vote(-1) }, '👎');
    if (voted) { upBtn.disabled = true; downBtn.disabled = true; }

    stage.append(
      card,
      h('div', { class: 'judge-actions' },
        downBtn,
        h('button', { class: 'judge-btn skip', 'data-testid': 'judge-skip', title: 'Next painting', onclick: () => advance() }, '⏭'),
        upBtn
      ),
      h('div', { class: 'judge-progress', 'data-testid': 'judge-progress' },
        `Painting ${index + 1} of ${queue.length} • ${judgedCount()} judged${voted ? ' • you already judged this one' : ''}`)
    );
  }

  show();
}
