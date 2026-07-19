// The leaderboard — community paintings ranked by Wilson-scored thumbs.
import { h } from './dom.js';
import { leaderboard } from '../core/community.js';
import { renderToCanvas } from '../core/export.js';

const MEDALS = ['🥇', '🥈', '🥉'];

export function renderLeaderboard(root, { store }) {
  root.innerHTML = '';
  root.append(
    h('h2', { class: 'view-heading' }, '🏆 Leaderboard'),
    h('p', { class: 'view-sub' },
      'Ranked by the community\'s thumbs — confidence-weighted, so one lucky vote never beats a beloved classic.')
  );

  const rows = leaderboard(store);
  const table = h('table', { class: 'lb-table', 'data-testid': 'lb-table' },
    h('thead', {}, h('tr', {},
      h('th', {}, 'Rank'), h('th', {}, 'Painting'), h('th', {}, 'Title'),
      h('th', {}, '👍'), h('th', {}, '👎'), h('th', {}, 'Score')
    )),
    h('tbody', {},
      rows.map((entry, i) => {
        const mine = entry.id.startsWith('sub-');
        const thumb = entry.thumb
          ? h('img', { class: 'lb-thumb', src: entry.thumb, alt: entry.title })
          : (() => { const c = renderToCanvas(entry.items, 180, 135); c.className = 'lb-thumb'; return c; })();
        return h('tr', { class: `lb-row${mine ? ' lb-mine' : ''}`, 'data-testid': 'lb-row', dataset: { entryId: entry.id } },
          h('td', { class: 'rank' }, MEDALS[i] || `${i + 1}`),
          h('td', {}, thumb),
          h('td', {},
            h('div', { class: 'lb-title' }, entry.title),
            h('div', { class: 'lb-artist' }, `by ${entry.artist}${mine ? ' (you!)' : ''}`)
          ),
          h('td', { 'data-testid': 'lb-up' }, `${entry.up}`),
          h('td', { 'data-testid': 'lb-down' }, `${entry.down}`),
          h('td', { class: 'lb-score' }, `${Math.round(entry.score * 100)}%`)
        );
      })
    )
  );
  root.append(table);
}
