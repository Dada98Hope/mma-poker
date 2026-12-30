// One <dialog> used for every sheet. It gives us focus handling, Escape and an
// inert background for free.
import { $, ICON, esc } from './dom.js';

const dlg = $('sheet');
let cur = null;

/**
 * @param {object} o
 * @param {string | (() => string)} o.title  a function if it can change while open
 * @param {() => string} o.render            body HTML
 * @param {Record<string, Function>} [o.on]  handlers for [data-do] clicks: (value, element)
 * @param {Record<string, Function>} [o.input] handlers for [data-in] input events: (value, element)
 * @param {(form: HTMLFormElement) => void} [o.submit]
 * @param {boolean} [o.locked] can't be dismissed without choosing
 * @param {boolean} [o.full]
 * @param {() => void} [o.back] shows a back button; must open the sheet this one came from
 */
export function openSheet(o) {
  o.from = dlg.open ? dlg.querySelector('.sheet-body')?.scrollTop || 0 : 0;
  cur = o;
  dlg.classList.toggle('full', !!o.full);
  draw();
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('.sheet-body').scrollTop = 0;
}

function draw() {
  const top = dlg.querySelector('.sheet-body')?.scrollTop || 0;
  const title = typeof cur.title === 'function' ? cur.title() : cur.title;
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<div class="sheet-head ${cur.back ? 'has-back' : ''}">${cur.back ? `<button class="icon-btn" data-back aria-label="Back">${ICON.back}</button>` : ''}<h2>${esc(title)}</h2>${cur.locked ? '' : `<button class="icon-btn" data-close aria-label="Close">${ICON.close}</button>`}</div>
    <div class="sheet-body">${cur.render()}</div>`;
  dlg.querySelector('.sheet-body').scrollTop = top;
}

/** Redraw in place, or from the top. */
export const refreshSheet = (top = false) => { if (dlg.open) { draw(); if (top === true) dlg.querySelector('.sheet-body').scrollTop = 0; } };
export const isSheetOpen = () => dlg.open;
export function closeSheet() { if (dlg.open) dlg.close(); }

dlg.addEventListener('cancel', e => { if (cur.locked) e.preventDefault(); });
// 'close' fires a moment after close(), by which time another sheet may have opened.
dlg.addEventListener('close', () => { if (!dlg.open) dlg.innerHTML = ''; });
dlg.addEventListener('click', e => {
  if (!dlg.open) return; // second half of a double tap
  if ((e.target === dlg && !cur.locked) || e.target.closest('[data-close]')) return closeSheet();
  if (e.target.closest('[data-back]')) {
    const { from, back } = cur;
    back();
    dlg.querySelector('.sheet-body').scrollTop = from;
    return;
  }
  const el = e.target.closest('[data-do]');
  if (el) cur.on?.[el.dataset.do]?.(el.dataset.v, el);
});
dlg.addEventListener('input', e => {
  const name = e.target.dataset?.in;
  if (name) cur.input?.[name]?.(e.target.value, e.target);
});
dlg.addEventListener('submit', e => {
  e.preventDefault();
  cur.submit?.(e.target);
});
