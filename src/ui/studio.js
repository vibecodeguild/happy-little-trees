// The Studio — where the painting happens.
import { h, toast, showModal } from './dom.js';
import { CANVAS_W, CANVAS_H, MAX_UNDO } from '../core/config.js';
import { PAINTS, paintById, mixPaints } from '../core/colors.js';
import { BRUSHES, brushById, StrokePainter } from '../core/brushes.js';
import { ELEMENTS, createElement, hitTest } from '../core/elements.js';
import { createPainting, renderScene, duplicatePainting, serializePainting, deserializePainting } from '../core/painting.js';
import { PREMADE_SCENES, THEMES, THEME_SWATCHES } from '../core/scenes.js';
import { RECIPES, mixRecipe } from '../core/recipes.js';
import { encouragement } from '../core/encouragement.js';
import { exportJpegDataUrl, makeThumb, downloadDataUrl, safeFilename, renderToCanvas } from '../core/export.js';
import { randomSeed } from '../core/rng.js';

export function createStudio({ store }) {
  const state = {
    painting: createPainting(),
    items: [],
    tool: 'paint',           // 'paint' | 'select' | 'place'
    brush: 'round',
    placeKind: null,
    color: paintById('sap-green').hex,
    size: brushById('round').defaultSize,
    opacity: 1,
    theme: 'classic',
    selectedId: null,
    mixTray: [],              // array of paint ids (repeats = parts)
    undoStack: [],
    redoStack: [],
    dirty: false,
    strokeCount: 0,
  };

  // live interaction state
  let painter = null;
  let activeStroke = null;
  let drag = null;
  let sliderGesture = false;

  // ------------------------------------------------------------- DOM refs
  let canvas, ctx, overlay, octx;
  let titleInput, undoBtn, redoBtn, inspectorBox, trayBox, currentColorEl, sizeOut, opacityOut, sizeSlider, opacitySlider, swatchRow;

  const selected = () => state.items.find((i) => i.id === state.selectedId) || null;

  // ------------------------------------------------------------- history
  function pushHistory() {
    state.undoStack.push(state.items.slice());
    if (state.undoStack.length > MAX_UNDO) state.undoStack.shift();
    state.redoStack.length = 0;
    syncToolbar();
  }
  function undo() {
    if (!state.undoStack.length) return;
    state.redoStack.push(state.items.slice());
    state.items = state.undoStack.pop();
    state.selectedId = null;
    state.dirty = true;
    afterChange();
    toast(encouragement('undo'));
  }
  function redo() {
    if (!state.redoStack.length) return;
    state.undoStack.push(state.items.slice());
    state.items = state.redoStack.pop();
    state.selectedId = null;
    state.dirty = true;
    afterChange();
  }

  // ------------------------------------------------------------- rendering
  function render() {
    renderScene(ctx, state.items, CANVAS_W, CANVAS_H);
  }
  function drawOverlay() {
    octx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    const el = selected();
    if (!el || el.type !== 'element') return;
    const def = ELEMENTS[el.kind];
    if (!def) return;
    const e = def.extent(el);
    octx.save();
    octx.strokeStyle = '#ffd98a';
    octx.lineWidth = 3;
    octx.setLineDash([10, 8]);
    octx.strokeRect(
      e.x0 * CANVAS_W, e.y0 * CANVAS_H,
      (e.x1 - e.x0) * CANVAS_W, (e.y1 - e.y0) * CANVAS_H
    );
    octx.restore();
  }
  function afterChange() {
    render();
    drawOverlay();
    renderInspector();
    syncToolbar();
  }

  // ------------------------------------------------------------- items
  function updateElement(id, patch) {
    state.items = state.items.map((it) => {
      if (it.id !== id) return it;
      const next = { ...it, ...patch };
      if (patch.colors) next.colors = { ...it.colors, ...patch.colors };
      return next;
    });
  }

  // ------------------------------------------------------------- tools
  function setTool(tool, placeKind = null) {
    state.tool = tool;
    state.placeKind = placeKind;
    if (tool !== 'select') { state.selectedId = null; drawOverlay(); renderInspector(); }
    canvas.classList.toggle('mode-select', tool === 'select');
    canvas.classList.toggle('mode-place', tool === 'place');
    document.querySelectorAll('[data-tool]').forEach((b) => {
      const isActive =
        (b.dataset.tool === 'pointer' && tool === 'select') ||
        (b.dataset.tool === `brush:${state.brush}` && tool === 'paint') ||
        (b.dataset.tool === `element:${placeKind}` && tool === 'place');
      b.classList.toggle('active', isActive);
    });
  }
  function setBrush(id) {
    state.brush = id;
    const b = brushById(id);
    state.size = b.defaultSize;
    sizeSlider.value = b.defaultSize;
    sizeOut.textContent = b.defaultSize;
    setTool('paint');
    toast(b.tip);
  }
  function setColor(hex) {
    state.color = hex;
    currentColorEl.style.background = hex;
  }

  // ------------------------------------------------------------- mixing
  function trayEntries() {
    const counts = {};
    for (const id of state.mixTray) counts[id] = (counts[id] || 0) + 1;
    return Object.entries(counts).map(([id, parts]) => ({ paint: paintById(id), parts }));
  }
  function trayMix() {
    return mixPaints(trayEntries().map((e) => ({ ryb: e.paint.ryb, parts: e.parts })));
  }
  function addToTray(paintId) {
    const before = new Set(state.mixTray);
    state.mixTray.push(paintId);
    setColor(trayMix().hex);
    renderTray();
    if (before.size >= 1 && !before.has(paintId)) toast(encouragement('mixed'));
  }
  function clearTray() {
    state.mixTray = [];
    renderTray();
  }
  function loadRecipe(recipe) {
    state.mixTray = recipe.parts.flatMap(({ paint, parts }) => Array(parts).fill(paint));
    setColor(mixRecipe(recipe).hex);
    renderTray();
    toast(`${recipe.name} — ${recipe.note}`);
  }
  function renderTray() {
    trayBox.innerHTML = '';
    const entries = trayEntries();
    if (!entries.length) {
      trayBox.append(h('p', { class: 'hint' }, 'Tap paint wells to mix them here, like a real palette.'));
      return;
    }
    trayBox.append(
      h('div', { class: 'mix-chips' },
        entries.map((e) =>
          h('span', { class: 'mix-chip', 'data-testid': `mix-chip-${e.paint.id}` },
            h('span', { class: 'dot', style: `background:${e.paint.hex}` }),
            `${e.paint.name} ×${e.parts}`
          )
        )
      ),
      h('div', { class: 'mix-result-row' },
        h('span', { class: 'mix-result', 'data-testid': 'mix-result', style: `background:${trayMix().hex}` }),
        h('span', { style: 'font-size:.78rem;color:#a89a80;font-style:italic;flex:1' }, 'your mix'),
        h('button', { class: 'mini-btn', 'data-testid': 'mix-clear', onclick: clearTray }, 'Wipe palette')
      )
    );
  }

  // ------------------------------------------------------------- pointer
  const normPoint = (e) => {
    const r = canvas.getBoundingClientRect();
    return [
      Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    ];
  };
  const q = (v) => Math.round(v * 10000) / 10000;

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const [nx, ny] = normPoint(e);
    canvas.setPointerCapture(e.pointerId);

    if (state.tool === 'place' && state.placeKind) {
      pushHistory();
      const el = createElement(state.placeKind, { x: q(nx), y: q(ny) });
      state.items.push(el);
      state.selectedId = el.id;
      state.dirty = true;
      setTool('select');
      afterChange();
      toast(encouragement('elementAdded'));
      return;
    }

    if (state.tool === 'select') {
      const hit = hitTest(state.items, nx, ny);
      state.selectedId = hit ? hit.id : null;
      if (hit) drag = { id: hit.id, ox: nx - hit.x, oy: ny - hit.y, pushed: false };
      drawOverlay();
      renderInspector();
      return;
    }

    // paint — the painter consumes the exact quantized points we record,
    // so replay-from-save reproduces the live stroke pixel-for-pixel.
    const qx = q(nx), qy = q(ny);
    activeStroke = {
      type: 'stroke',
      id: `s-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      brush: state.brush,
      color: state.color,
      size: state.size,
      opacity: state.opacity,
      seed: randomSeed(),
      points: [[qx, qy]],
    };
    painter = new StrokePainter(ctx, activeStroke, CANVAS_W, CANVAS_H);
    painter.addPoint(qx, qy);
  }

  function onPointerMove(e) {
    const [nx, ny] = normPoint(e);
    if (activeStroke && painter) {
      const qx = q(nx), qy = q(ny);
      painter.addPoint(qx, qy);
      activeStroke.points.push([qx, qy]);
      return;
    }
    if (drag && state.tool === 'select') {
      if (!drag.pushed) { pushHistory(); drag.pushed = true; }
      updateElement(drag.id, { x: q(nx - drag.ox), y: q(ny - drag.oy) });
      state.dirty = true;
      render();
      drawOverlay();
    }
  }

  function onPointerUp() {
    if (activeStroke) {
      pushHistory();
      state.items.push(activeStroke);
      state.dirty = true;
      state.strokeCount++;
      if (state.strokeCount === 1) toast(encouragement('firstStroke'));
      else if (state.strokeCount % 6 === 0) toast(encouragement('stroke'));
      activeStroke = null;
      painter = null;
      syncToolbar();
      return;
    }
    drag = null;
  }

  // ------------------------------------------------------------- inspector
  function renderInspector() {
    inspectorBox.innerHTML = '';
    const el = selected();
    if (!el) {
      inspectorBox.append(h('p', { class: 'inspector-empty' },
        'Select an element with the pointer tool to resize, recolor, or rearrange it.'));
      return;
    }
    const def = ELEMENTS[el.kind];
    const idx = state.items.findIndex((i) => i.id === el.id);

    const sizeInput = h('input', {
      type: 'range', min: '0.3', max: '2.5', step: '0.05', value: el.scale,
      'data-testid': 'inspector-size',
      oninput: (e) => {
        if (!sliderGesture) { pushHistory(); sliderGesture = true; }
        updateElement(el.id, { scale: parseFloat(e.target.value) });
        state.dirty = true;
        render(); drawOverlay();
      },
      onchange: () => { sliderGesture = false; },
    });

    inspectorBox.append(
      h('div', { class: 'inspector-title' }, h('span', {}, def.icon), h('strong', {}, def.name)),
      h('div', { class: 'slider-row' }, h('label', {}, 'Size'), sizeInput),
      ...def.colorSlots.map((slot) =>
        h('div', { class: 'color-slot-row' },
          h('label', {}, slot.label),
          h('input', {
            type: 'color', value: el.colors[slot.key],
            'data-testid': `inspector-color-${slot.key}`,
            oninput: (e) => {
              if (!sliderGesture) { pushHistory(); sliderGesture = true; }
              updateElement(el.id, { colors: { [slot.key]: e.target.value } });
              state.dirty = true;
              render(); drawOverlay();
            },
            onchange: () => { sliderGesture = false; },
          })
        )
      ),
      h('div', { class: 'inspector-actions' },
        h('button', { class: 'mini-btn', 'data-testid': 'inspector-flip', onclick: () => {
          pushHistory(); updateElement(el.id, { flip: !el.flip }); state.dirty = true; render(); drawOverlay();
        } }, '↔ Flip'),
        h('button', { class: 'mini-btn', 'data-testid': 'inspector-shuffle', onclick: () => {
          pushHistory(); updateElement(el.id, { seed: randomSeed() }); state.dirty = true; render(); drawOverlay();
        } }, '🎲 Vary'),
        h('button', { class: 'mini-btn', 'data-testid': 'inspector-back', disabled: idx <= 0 ? '' : undefined, onclick: () => {
          if (idx <= 0) return;
          pushHistory();
          const items = state.items.slice();
          [items[idx - 1], items[idx]] = [items[idx], items[idx - 1]];
          state.items = items; state.dirty = true; render(); drawOverlay(); renderInspector();
        } }, '▼ Back'),
        h('button', { class: 'mini-btn', 'data-testid': 'inspector-forward', disabled: idx >= state.items.length - 1 ? '' : undefined, onclick: () => {
          if (idx >= state.items.length - 1) return;
          pushHistory();
          const items = state.items.slice();
          [items[idx + 1], items[idx]] = [items[idx], items[idx + 1]];
          state.items = items; state.dirty = true; render(); drawOverlay(); renderInspector();
        } }, '▲ Front'),
        h('button', { class: 'mini-btn primary', 'data-testid': 'inspector-duplicate', onclick: () => {
          pushHistory();
          const copy = { ...el, id: `el-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
            x: Math.min(1, el.x + 0.05), colors: { ...el.colors }, seed: randomSeed() };
          state.items.push(copy);
          state.selectedId = copy.id;
          state.dirty = true;
          afterChange();
        } }, '⧉ Duplicate'),
        h('button', { class: 'mini-btn danger', 'data-testid': 'inspector-delete', onclick: () => {
          pushHistory();
          state.items = state.items.filter((i) => i.id !== el.id);
          state.selectedId = null;
          state.dirty = true;
          afterChange();
        } }, '🗑 Remove')
      )
    );
  }

  // ------------------------------------------------------------- toolbar / files
  function syncToolbar() {
    undoBtn.disabled = !state.undoStack.length;
    redoBtn.disabled = !state.redoStack.length;
  }

  function loadPainting(p) {
    state.painting = deserializePainting(serializePainting(p)); // deep copy
    state.items = state.painting.items;
    state.painting.items = [];
    state.undoStack = [];
    state.redoStack = [];
    state.selectedId = null;
    state.dirty = false;
    titleInput.value = state.painting.name;
    afterChange();
  }

  function startNew(items, name) {
    loadPainting(createPainting({ name, items }));
    state.dirty = items.length > 0;
  }

  function save() {
    state.painting.name = titleInput.value.trim() || 'Untitled Masterpiece';
    const record = store.savePainting({ ...state.painting, items: state.items }, makeThumb(state.items));
    if (!record) {
      toast('Storage is full — try deleting an old painting from your gallery.');
      return null;
    }
    state.painting.updatedAt = record.updatedAt;
    state.dirty = false;
    toast(encouragement('save'));
    return record;
  }

  function duplicateCurrent() {
    if (!save()) return;
    const dup = duplicatePainting({ ...state.painting, items: state.items });
    store.savePainting(dup, makeThumb(dup.items));
    loadPainting(dup);
    toast(encouragement('duplicate'));
  }

  function exportCurrent() {
    const name = titleInput.value.trim() || 'masterpiece';
    downloadDataUrl(exportJpegDataUrl(state.items), safeFilename(name));
    toast(encouragement('export'));
  }

  function openNewModal() {
    const pick = (items, name) => {
      if (state.dirty && !window.confirm('Start a new painting? Unsaved changes will be lost.')) return;
      modal.close();
      startNew(items, name);
    };
    const themeBlocks = THEMES.map((theme) => {
      const scenes = PREMADE_SCENES.filter((s) => s.theme === theme.id);
      if (!scenes.length) return [];
      return [
        h('p', { class: 'scene-theme-label' }, `${theme.icon} ${theme.name}`),
        h('div', { class: 'scene-grid' }, scenes.map((s) => {
          const preview = renderToCanvas(s.build(), 240, 180);
          return h('button', { class: 'scene-card', 'data-testid': `new-scene-${s.id}`, onclick: () => pick(s.build(), s.name) },
            preview,
            h('div', { class: 'scene-name' }, s.name),
            h('div', { class: 'scene-tag' }, s.tagline)
          );
        })),
      ];
    });
    const modal = showModal({
      title: 'Start a new painting',
      sub: 'A blank canvas, or a head start — every premade element stays fully editable.',
      testid: 'new-modal',
      content: h('div', {},
        h('p', { class: 'scene-theme-label' }, '⬜ From scratch'),
        h('div', { class: 'scene-grid' },
          h('button', { class: 'scene-card', 'data-testid': 'new-blank', onclick: () => pick([], 'Untitled Masterpiece') },
            renderToCanvas([], 240, 180),
            h('div', { class: 'scene-name' }, 'Blank Canvas'),
            h('div', { class: 'scene-tag' }, 'Just you and the liquid white.')
          )
        ),
        themeBlocks
      ),
    });
  }

  // ------------------------------------------------------------- mount
  function mount(root) {
    // left panel: tools + elements
    const brushButtons = BRUSHES.map((b) =>
      h('button', {
        class: 'tool-btn', 'data-tool': `brush:${b.id}`, 'data-testid': `brush-${b.id}`,
        title: b.tip, onclick: () => setBrush(b.id),
      }, h('span', { class: 'icon' }, b.icon), b.name)
    );
    sizeOut = h('output', {}, state.size);
    sizeSlider = h('input', {
      type: 'range', min: '4', max: '160', value: state.size, 'data-testid': 'brush-size',
      oninput: (e) => { state.size = parseInt(e.target.value, 10); sizeOut.textContent = e.target.value; },
    });
    opacityOut = h('output', {}, '100%');
    opacitySlider = h('input', {
      type: 'range', min: '10', max: '100', value: '100', 'data-testid': 'brush-opacity',
      oninput: (e) => { state.opacity = parseInt(e.target.value, 10) / 100; opacityOut.textContent = `${e.target.value}%`; },
    });

    const elementButtons = Object.entries(ELEMENTS).map(([kind, def]) =>
      h('button', {
        class: 'tool-btn', 'data-tool': `element:${kind}`, 'data-testid': `element-${kind}`,
        title: `Click, then click the canvas to place a ${def.name}`,
        onclick: () => { setTool('place', kind); toast(`Now click the canvas to place your ${def.name.toLowerCase()}.`); },
      }, h('span', { class: 'icon' }, def.icon), def.name)
    );

    const leftPanel = h('div', {},
      h('div', { class: 'panel' },
        h('h3', {}, 'Tools'),
        h('button', { class: 'tool-btn', 'data-tool': 'pointer', 'data-testid': 'tool-pointer', onclick: () => setTool('select') },
          h('span', { class: 'icon' }, '👆'), 'Move & Edit'),
        ...brushButtons,
        h('div', { class: 'slider-row' }, h('label', {}, 'Size'), sizeSlider, sizeOut),
        h('div', { class: 'slider-row' }, h('label', {}, 'Paint'), opacitySlider, opacityOut)
      ),
      h('div', { class: 'panel' },
        h('h3', {}, 'Happy Elements'),
        h('div', { class: 'element-grid' }, elementButtons)
      )
    );

    // center: toolbar + canvas
    titleInput = h('input', {
      class: 'title-input', type: 'text', value: state.painting.name,
      'data-testid': 'title-input', 'aria-label': 'Painting title',
      oninput: () => { state.dirty = true; },
    });
    undoBtn = h('button', { class: 'tb-btn', 'data-testid': 'btn-undo', disabled: '', onclick: undo }, '↩ Undo');
    redoBtn = h('button', { class: 'tb-btn', 'data-testid': 'btn-redo', disabled: '', onclick: redo }, '↪ Redo');

    canvas = h('canvas', { id: 'paint-canvas', width: CANVAS_W, height: CANVAS_H, 'data-testid': 'canvas' });
    overlay = h('canvas', { id: 'overlay-canvas', width: CANVAS_W, height: CANVAS_H });
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    octx = overlay.getContext('2d');

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const centerColumn = h('div', { class: 'canvas-column' },
      h('div', { class: 'canvas-toolbar' },
        h('button', { class: 'tb-btn primary', 'data-testid': 'btn-new', onclick: openNewModal }, '✚ New'),
        h('button', { class: 'tb-btn', 'data-testid': 'btn-save', onclick: save }, '💾 Save'),
        h('button', { class: 'tb-btn', 'data-testid': 'btn-duplicate', onclick: duplicateCurrent }, '⧉ Duplicate'),
        h('button', { class: 'tb-btn', 'data-testid': 'btn-export', onclick: exportCurrent }, '📤 Export JPG'),
        h('span', { class: 'spacer' }),
        titleInput,
        undoBtn,
        redoBtn
      ),
      h('div', { class: 'easel' }, canvas, overlay)
    );

    // right panel: paint station + inspector
    currentColorEl = h('div', { class: 'current-color', 'data-testid': 'current-color', style: `background:${state.color}` });
    trayBox = h('div', { class: 'mix-tray', 'data-testid': 'mix-tray' });
    inspectorBox = h('div', { 'data-testid': 'inspector' });

    const wells = h('div', { class: 'wells' },
      PAINTS.map((p) =>
        h('button', {
          class: 'well', title: p.name, 'data-testid': `well-${p.id}`,
          style: `background:${p.hex}`,
          onclick: () => addToTray(p.id),
        })
      )
    );

    swatchRow = h('div', { class: 'swatch-row', 'data-testid': 'swatch-row' });
    const themeSelect = h('select', { class: 'theme-select', 'data-testid': 'theme-select',
      onchange: (e) => { state.theme = e.target.value; renderSwatches(); } },
      THEMES.map((t) => h('option', { value: t.id }, `${t.icon} ${t.name}`))
    );
    function renderSwatches() {
      swatchRow.innerHTML = '';
      for (const hex of THEME_SWATCHES[state.theme]) {
        swatchRow.append(h('button', {
          class: 'swatch', style: `background:${hex}`, title: hex,
          'data-testid': `swatch-${hex.slice(1)}`,
          onclick: () => { clearTray(); setColor(hex); },
        }));
      }
    }
    renderSwatches();

    const rightPanel = h('div', {},
      h('div', { class: 'panel' },
        h('h3', {}, "Bob's Palette"),
        h('div', { class: 'current-color-row' }, currentColorEl,
          h('span', { class: 'current-color-label' }, 'your color — tap wells below to mix')),
        wells,
        trayBox,
        h('h3', { style: 'margin-top:12px' }, 'Recipes'),
        h('div', { class: 'recipe-list' },
          RECIPES.map((r) => {
            const mixed = mixRecipe(r);
            return h('button', { class: 'recipe-btn', 'data-testid': `recipe-${r.id}`, onclick: () => loadRecipe(r) },
              h('span', { class: 'dot', style: `background:${mixed.hex}` }),
              h('span', {}, r.name, h('small', {}, r.note))
            );
          })
        ),
        h('h3', { style: 'margin-top:12px' }, 'Theme Colors'),
        themeSelect,
        swatchRow
      ),
      h('div', { class: 'panel' },
        h('h3', {}, 'Element Inspector'),
        inspectorBox
      )
    );

    root.append(leftPanel, centerColumn, rightPanel);

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selected()) {
        pushHistory();
        state.items = state.items.filter((i) => i.id !== state.selectedId);
        state.selectedId = null;
        state.dirty = true;
        afterChange();
      }
    });

    renderTray();
    setTool('paint');
    afterChange();
  }

  return {
    mount,
    openPainting: loadPainting,
    startNew,
    save,
    getState: () => ({
      paintingId: state.painting.id,
      name: titleInput ? titleInput.value : state.painting.name,
      itemCount: state.items.length,
      elementCount: state.items.filter((i) => i.type === 'element').length,
      strokeCount: state.items.filter((i) => i.type === 'stroke').length,
      selectedId: state.selectedId,
      selectedItem: selected(),
      tool: state.tool,
      brush: state.brush,
      color: state.color,
      dirty: state.dirty,
      canUndo: state.undoStack.length > 0,
      canRedo: state.redoStack.length > 0,
      items: state.items,
    }),
  };
}
