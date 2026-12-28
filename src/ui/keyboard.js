// The on-screen piano (ST-004): a zoomed window of big keys, a mini-map of the whole keyboard,
// letters on the keys, a star on middle C, and several fingers at once.
import { DEFAULT_RANGE, layout, labelFor, whites, windowFor } from './keyboard-layout.js';
import { star } from './clay.js';

const MIDDLE_C = 60;

/**
 * @param {HTMLElement} el  an empty element; the keyboard fills it
 * @param {object} o
 * @param {(midi:number)=>void} o.onKey  called the instant a key goes down
 * @param {number} [o.low] @param {number} [o.high]  the real keyboard's range
 * @param {string} [o.labels] 'letters' | 'letters+colors' | 'colors' | 'none'
 */
export function createKeyboard(
  el,
  { onKey, low = DEFAULT_RANGE.low, high = DEFAULT_RANGE.high, labels = 'letters' } = {},
) {
  el.classList.add('kb');
  el.innerHTML = '<div class="kb-mini" aria-label="Whole keyboard"></div><div class="kb-keys"></div>';
  const mini = el.querySelector('.kb-mini');
  const keysEl = el.querySelector('.kb-keys');
  let win = windowFor([], { low, high });
  const down = new Map(); // pointerId -> key element
  const marks = { glow: new Set(), label: new Set() };

  function drawMini() {
    const ws = whites(low, high);
    const w = 100 / ws.length;
    const i0 = ws.indexOf(win.lo);
    const i1 = ws.indexOf(win.hi);
    mini.innerHTML =
      `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">` +
      ws
        .map(
          (m, i) =>
            `<rect x="${i * w}" y="0" width="${w * 0.9}" height="10" rx=".4" class="${m === MIDDLE_C ? 'mc' : ''}"/>`,
        )
        .join('') +
      `<rect class="win" x="${i0 * w}" y="0" width="${(i1 - i0 + 1) * w}" height="10" rx=".8"/></svg>`;
  }

  function drawKeys() {
    keysEl.innerHTML = layout(win.lo, win.hi)
      .map(({ midi, black }) => {
        const { text } = labelFor(midi, labels);
        const starSvg =
          midi === MIDDLE_C
            ? `<svg class="kb-star" viewBox="-12 -12 24 24" aria-hidden="true">${star(0, 0, 11, '#F2B53A')}</svg>`
            : '';
        return `<div class="key ${black ? 'b' : 'w'}" data-midi="${midi}">${text ? `<span class="lab">${text}</span>` : ''}${starSvg}</div>`;
      })
      .join('');
    // Positions and colours go through CSSOM (the CSP forbids style="" in markup).
    for (const k of layout(win.lo, win.hi)) {
      const node = keysEl.querySelector(`[data-midi="${k.midi}"]`);
      node.style.left = `${k.x}%`;
      node.style.width = `${k.w}%`;
      const { color } = labelFor(k.midi, labels);
      if (color) node.style.setProperty('--tint', color);
      node.classList.toggle('tinted', !!color);
    }
    drawMarks();
    drawMini();
  }
  // Marks change in place, so keys under a finger stay pressed.
  function drawMarks() {
    for (const node of keysEl.querySelectorAll('.key')) {
      const m = Number(node.dataset.midi);
      node.classList.toggle('glow', marks.glow.has(m));
      node.classList.toggle('label', marks.label.has(m));
    }
  }

  const keyAt = (midi) => keysEl.querySelector(`[data-midi="${midi}"]`);
  function release(id) {
    down.get(id)?.classList.remove('lit');
    down.delete(id);
  }
  keysEl.addEventListener('pointerdown', (e) => {
    const k = e.target.closest('.key');
    if (!k) return;
    e.preventDefault();
    const midi = Number(k.dataset.midi);
    k.classList.add('lit');
    down.set(e.pointerId, k);
    onKey?.(midi);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave'])
    keysEl.addEventListener(t, (e) => release(e.pointerId));
  // Tapping the mini-map moves the window there.
  mini.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const r = mini.getBoundingClientRect();
    const ws = whites(low, high);
    const at = ws[Math.min(ws.length - 1, Math.floor(((e.clientX - r.left) / r.width) * ws.length))];
    api.show([at]);
  });

  const api = {
    get window() {
      return { ...win };
    },
    /** Zoom to the notes in use. */
    show(notes) {
      win = windowFor(notes, { low, high });
      drawKeys();
    },
    setLabels(style) {
      labels = style;
      drawKeys();
    },
    glow(ms) {
      marks.glow = new Set(ms);
      drawMarks();
    },
    label(ms) {
      marks.label = new Set(ms);
      drawMarks();
    },
    /** Light a key briefly (when Pip plays it). */
    flash(midi, ms = 300) {
      const k = keyAt(midi);
      if (!k) return;
      k.classList.add('lit');
      setTimeout(() => k.classList.remove('lit'), ms);
    },
  };
  drawKeys();
  return api;
}
