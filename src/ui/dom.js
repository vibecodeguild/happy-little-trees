// Tiny DOM helpers, toast notifications, and modal dialogs.

export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined) continue;
    node.append(child.nodeType ? child : document.createTextNode(child));
  }
  return node;
}

let toastTimer = new Map();
export function toast(message) {
  if (!message) return;
  const root = document.getElementById('toast-root');
  const node = h('div', { class: 'toast', 'data-testid': 'toast' }, message);
  root.append(node);
  while (root.children.length > 3) root.firstChild.remove();
  const t = setTimeout(() => node.remove(), 4200);
  toastTimer.set(node, t);
}

export function showModal({ title, sub, content, testid }) {
  const root = document.getElementById('modal-root');
  const modal = h('div', { class: 'modal', 'data-testid': testid || 'modal' });
  const overlay = h('div', { class: 'modal-overlay' }, modal);
  const close = () => overlay.remove();
  modal.append(
    h('button', { class: 'modal-close', 'data-testid': 'modal-close', onclick: close }, '✕'),
    h('h2', {}, title),
    sub ? h('p', { class: 'modal-sub' }, sub) : null,
    content
  );
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  root.append(overlay);
  return { close };
}
