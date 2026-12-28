// Small DOM helpers shared by the step screens. Only used by the UI layer.
import { explain } from '../help.js';
import { blocksHTML } from '../report.js';
import { toNumber } from '../dataset.js';

/** Create an element: h('button', {class:'x', onclick}, 'text', child...). */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value' && 'value' in el) { el.setAttribute('value', v); el.value = v; }
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

/* ---------- "i" buttons and the glossary popover ---------- */

let lastTrigger = null;

function popover() { return document.getElementById('popover'); }

export function closePopover() {
  const p = popover();
  if (!p || p.hidden) return;
  p.hidden = true;
  if (lastTrigger) { lastTrigger.setAttribute('aria-expanded', 'false'); if (lastTrigger.isConnected) lastTrigger.focus(); }
  lastTrigger = null;
}

function openPopover(term, btn) {
  const p = popover();
  if (!p) return;
  if (lastTrigger === btn && !p.hidden) { closePopover(); return; }
  if (lastTrigger) lastTrigger.setAttribute('aria-expanded', 'false');
  lastTrigger = btn;
  btn.setAttribute('aria-expanded', 'true');
  p.querySelector('#popover-title').textContent = term.charAt(0).toUpperCase() + term.slice(1);
  p.querySelector('#popover-text').textContent = explain(term);
  p.hidden = false;
  const r = btn.getBoundingClientRect();
  const width = Math.min(340, window.innerWidth - 24);
  p.style.width = `${width}px`;
  const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12));
  let top = r.bottom + 8;
  const ph = p.offsetHeight;
  if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
  p.style.left = `${left}px`;
  p.style.top = `${top}px`;
  p.querySelector('#popover-close').focus();
}

/** Install document-level handlers once (Esc, click outside). */
export function initPopover() {
  const p = popover();
  p.querySelector('#popover-close').addEventListener('click', closePopover);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePopover(); });
  document.addEventListener('mousedown', (e) => {
    if (!p.hidden && !p.contains(e.target) && !(lastTrigger && lastTrigger.contains(e.target))) closePopover();
  });
  window.addEventListener('resize', closePopover);
}

/** The "i" button for a glossary term. */
export function info(term) {
  return h('button', {
    type: 'button', class: 'info', 'aria-label': `What does “${term}” mean?`, title: `What does “${term}” mean?`,
    'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'data-term': term,
    onclick: (e) => openPopover(term, e.currentTarget),
  }, 'i');
}

/** Heading with an optional "i" button. */
export function heading(level, text, term) {
  return h(`h${level}`, {}, text, term ? ' ' : null, term ? info(term) : null);
}

/* ---------- form fields that remember what was typed ---------- */

const memory = new Map();
export function remembered(id, fallback) { return memory.has(id) ? memory.get(id) : fallback; }
export function remember(id, value) { memory.set(id, value); }
export function forget(id) { memory.delete(id); }

/**
 * A labelled field: text input (default), select (options:[{value,label}]) or textarea.
 * Returns the wrapper; the control has the given id, the error line `${id}-err`.
 */
export function field({ id, label, term, value = '', hint, kind = 'input', options, inputmode = 'decimal', placeholder, rows, cls }) {
  let control;
  const current = remembered(id, value);
  const describedBy = [hint ? `${id}-hint` : null, `${id}-err`].filter(Boolean).join(' ');
  if (kind === 'select') {
    control = h('select', { id, 'aria-describedby': describedBy },
      options.map((o) => h('option', { value: o.value }, o.label)));
    control.value = options.some((o) => String(o.value) === String(current)) ? current : (options[0]?.value ?? '');
  } else if (kind === 'textarea') {
    control = h('textarea', { id, rows: rows || 6, 'aria-describedby': describedBy, placeholder, spellcheck: 'false' });
    control.value = current;
  } else {
    control = h('input', { id, type: 'text', inputmode, autocomplete: 'off', 'aria-describedby': describedBy, placeholder });
    control.value = current;
  }
  control.addEventListener(kind === 'select' ? 'change' : 'input', () => remember(id, control.value));
  return h('div', { class: `field ${cls || ''}` },
    h('div', { class: 'label-row' }, h('label', { for: id }, label), term ? info(term) : null),
    control,
    hint ? h('p', { class: 'hint', id: `${id}-hint` }, hint) : null,
    h('p', { class: 'error', id: `${id}-err`, 'aria-live': 'polite' }));
}

/** Radio group inside a fieldset. */
export function radios({ name, legend, term, options, value, onchange }) {
  const current = remembered(name, value);
  return h('fieldset', { class: 'radios' },
    h('legend', {}, legend, term ? ' ' : null, term ? info(term) : null),
    options.map((o) => {
      const id = `${name}-${o.value}`;
      const input = h('input', { type: 'radio', id, name, value: o.value });
      input.checked = String(o.value) === String(current);
      input.addEventListener('change', () => { remember(name, o.value); if (onchange) onchange(o.value); });
      return h('div', { class: 'radio' }, input, h('label', { for: id }, o.label));
    }),
    h('p', { class: 'error', id: `${name}-err`, 'aria-live': 'polite' }));
}

export function radioValue(name) {
  const el = document.querySelector(`input[name="${CSS.escape(name)}"]:checked`);
  return el ? el.value : null;
}

/* ---------- reading inputs and showing errors next to them ---------- */

export class FieldError extends Error {
  constructor(fieldId, message) { super(message); this.fieldId = fieldId; }
}

export function value(id) { const el = document.getElementById(id); return el ? el.value : ''; }

/**
 * Read a number typed by a person ("5", "5,5", "1.234,5" all work).
 * opts: {label, optional, integer, min, max, minExclusive, maxExclusive}
 */
export function readNumber(id, { label, optional = false, integer = false, min, max, minExclusive = false, maxExclusive = false } = {}) {
  const raw = value(id).trim();
  if (raw === '') {
    if (optional) return null;
    throw new FieldError(id, `Please fill in “${label}”.`);
  }
  const n = toNumber(raw);
  if (n === null || Number.isNaN(n)) throw new FieldError(id, `“${raw}” is not a number. Please type a number, for example 5 or 2,5.`);
  if (integer && !Number.isInteger(n)) throw new FieldError(id, `“${label}” must be a whole number (no decimals).`);
  if (min !== undefined && (minExclusive ? n <= min : n < min)) throw new FieldError(id, `“${label}” must be ${minExclusive ? 'more than' : 'at least'} ${min}.`);
  if (max !== undefined && (maxExclusive ? n >= max : n > max)) throw new FieldError(id, `“${label}” must be ${maxExclusive ? 'less than' : 'at most'} ${max}.`);
  return n;
}

export function setError(id, msg) {
  const err = document.getElementById(`${id}-err`);
  const ctl = document.getElementById(id);
  if (err) err.textContent = msg;
  if (ctl) { ctl.setAttribute('aria-invalid', 'true'); }
  return Boolean(err);
}

export function clearErrors(root) {
  root.querySelectorAll('.error').forEach((e) => { e.textContent = ''; });
  root.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
}

/**
 * Run `fn`, showing any problem inline: FieldError → next to its field;
 * RangeError → next to the field whose pattern matches the message (routes: [[RegExp, fieldId]]),
 * otherwise in the form's own error line `${formId}-err`.
 */
export function attempt(formId, routes, fn) {
  const form = document.getElementById(formId);
  if (form) clearErrors(form);
  try {
    return fn();
  } catch (e) {
    let target = null;
    if (e instanceof FieldError) target = e.fieldId;
    else if (e instanceof RangeError) {
      const hit = (routes || []).find(([re]) => re.test(e.message));
      if (hit) target = hit[1];
    }
    const msg = e instanceof RangeError || e instanceof FieldError ? e.message : `Something went wrong: ${e.message}`;
    if (!(target && setError(target, msg))) setError(formId, msg);
    const first = document.getElementById(target && document.getElementById(target) ? target : `${formId}-err`);
    if (first && first.focus && target) first.focus();
    return undefined;
  }
}

/** The form-level error line. */
export function formError(formId) {
  return h('p', { class: 'error form-error', id: `${formId}-err`, 'aria-live': 'polite' });
}

/* ---------- results ---------- */

/** Fill a container with result blocks (same badge rule as the exported reports). */
export function showBlocks(container, blocks) {
  container.innerHTML = blocksHTML(blocks); // every value is escaped by report.js
  // keyboard users can focus a badge to read how it was checked
  container.querySelectorAll('.badge.ok, .badge.bad').forEach((b) => { b.tabIndex = 0; });
  return container;
}

export function resultBox(id) {
  return h('div', { class: 'result', id, 'aria-live': 'polite' });
}

/** Scale a Checked (e.g. proportion → percent) for display; both values are scaled. */
export function scaleChecked(c, k) {
  return c ? { ...c, value: c.value * k, check: c.check * k } : c;
}

/** Card wrapper. */
export function card(title, term, ...children) {
  return h('section', { class: 'card' }, heading(2, title, term), ...children);
}

export function button(text, onclick, attrs = {}) {
  return h('button', { type: 'button', ...attrs, onclick }, text);
}
