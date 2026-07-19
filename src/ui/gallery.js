// My Gallery — the user's saved paintings: open, duplicate, export, submit, delete.
import { h, toast, showModal } from './dom.js';
import { duplicatePainting } from '../core/painting.js';
import { exportJpegDataUrl, makeThumb, downloadDataUrl, safeFilename, renderToCanvas } from '../core/export.js';
import { submitPainting } from '../core/community.js';
import { encouragement } from '../core/encouragement.js';

export function renderGallery(root, { store, onOpen }) {
  root.innerHTML = '';
  root.append(
    h('h2', { class: 'view-heading' }, '🖼️ My Gallery'),
    h('p', { class: 'view-sub' }, 'Every painting you save lives here. Open one to keep working, or share it with the world.')
  );

  const paintings = store.listPaintings();
  if (!paintings.length) {
    root.append(h('div', { class: 'empty-state', 'data-testid': 'gallery-empty' },
      'No masterpieces yet. Head to the Studio and make a happy little something.'));
    return;
  }

  const grid = h('div', { class: 'gallery-grid' });
  for (const p of paintings) {
    const img = p.thumb
      ? h('img', { src: p.thumb, alt: p.name })
      : renderToCanvas(p.items, 320, 240);
    const card = h('div', { class: 'painting-card', 'data-testid': 'gallery-card', dataset: { paintingId: p.id, paintingName: p.name } },
      img,
      h('div', { class: 'card-body' },
        h('div', { class: 'card-title' }, p.name),
        h('div', { class: 'card-meta' }, `last touched ${new Date(p.updatedAt).toLocaleString()}`)
      ),
      h('div', { class: 'card-actions' },
        h('button', { class: 'card-btn primary', 'data-testid': 'card-open', onclick: () => onOpen(p) }, '🖌️ Open'),
        h('button', { class: 'card-btn', 'data-testid': 'card-duplicate', onclick: () => {
          const dup = duplicatePainting(p);
          store.savePainting(dup, makeThumb(dup.items));
          toast(encouragement('duplicate'));
          renderGallery(root, { store, onOpen });
        } }, '⧉ Duplicate'),
        h('button', { class: 'card-btn', 'data-testid': 'card-export', onclick: () => {
          downloadDataUrl(exportJpegDataUrl(p.items), safeFilename(p.name));
          toast(encouragement('export'));
        } }, '📤 Export'),
        h('button', { class: 'card-btn', 'data-testid': 'card-submit', onclick: () => openSubmitModal(p) }, '🏆 Submit'),
        h('button', { class: 'card-btn danger', 'data-testid': 'card-delete', onclick: () => {
          if (!window.confirm(`Send "${p.name}" to a better place? This can't be undone.`)) return;
          store.deletePainting(p.id);
          renderGallery(root, { store, onOpen });
        } }, '🗑')
      )
    );
    grid.append(card);
  }
  root.append(grid);

  function openSubmitModal(p) {
    const already = store.listSubmissions().some((s) => s.title === p.name && JSON.stringify(s.items) === JSON.stringify(p.items));
    const input = h('input', {
      type: 'text', placeholder: 'Your artist name',
      value: store.getProfile().artist || '', 'data-testid': 'submit-artist',
    });
    const modal = showModal({
      title: `Submit "${p.name}" to the community`,
      sub: already
        ? 'Heads up: an identical version is already submitted. Submitting again creates a second entry.'
        : 'Your painting joins the Hot or Not gallery and competes on the leaderboard.',
      testid: 'submit-modal',
      content: h('div', {},
        h('label', {}, 'Sign your work:'),
        input,
        h('div', { class: 'modal-actions' },
          h('button', { class: 'modal-btn', onclick: () => modal.close() }, 'Not yet'),
          h('button', { class: 'modal-btn primary', 'data-testid': 'submit-confirm', onclick: () => {
            const artist = input.value.trim() || 'Anonymous Painter';
            store.setProfile({ artist });
            const sub = submitPainting(store, { name: p.name, items: p.items }, artist);
            modal.close();
            toast(sub ? encouragement('submit') : 'Storage is full — could not submit.');
          } }, '🏆 Submit it')
        )
      ),
    });
  }
}
