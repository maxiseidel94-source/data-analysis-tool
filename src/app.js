// The only DOM layer: renders the six steps and calls the pure modules.
import { History } from './clean.js';
import { sectionHTML, fullReportHTML } from './report.js';
import { h, initPopover, info, button } from './ui/dom.js';
import * as topics from './ui/topics.js';
import { getTopic } from './topics.js';
import * as plan from './ui/plan.js';
import * as collect from './ui/collect.js';
import * as clean from './ui/clean.js';
import * as processStep from './ui/process.js';
import * as analyse from './ui/analyse.js';
import * as report from './ui/report-step.js';

const STEPS = [
  { id: 'topic', label: 'Topic', mod: topics },
  { id: 'plan', label: 'Plan', mod: plan },
  { id: 'collect', label: 'Collect', mod: collect },
  { id: 'clean', label: 'Clean', mod: clean },
  { id: 'process', label: 'Process', mod: processStep },
  { id: 'analyse', label: 'Analyse', mod: analyse },
  { id: 'report', label: 'Report', mod: report },
];

const STATUS_TEXT = { empty: 'not started', optional: 'optional', done: 'done', warn: 'needs attention' };

/** All app state lives here. */
const state = {
  step: 'topic',
  topic: null,            // chosen topic id (optional first step)
  history: null,          // History of the loaded Dataset (undo log)
  source: null,           // { name, warnings: string[] }
  planResults: {},        // tab id → result block(s)
  analysisResults: new Map(), // key → result block (newest last)
  notes: '',
  reportMade: false,
  flash: null,            // { step, text } short message after an action
};

const ctx = {
  state,
  steps: STEPS,
  ds() { return state.history ? state.history.current : null; },
  /** Load a new dataset (replaces the old one and its change log). */
  setData(ds, source) {
    state.history = new History(ds);
    state.source = source;
    state.analysisResults = new Map();
  },
  /** Apply a change to the data through the undo log; errors propagate to the caller's form. */
  apply(label, fn, flash) {
    state.history.apply(label, fn);
    ctx.flash(flash || `Done: ${label.replace(/^\w+: /, '')}.`);
    ctx.rerender();
  },
  undo() {
    const log = state.history.log;
    if (!log.length) return;
    const last = log[log.length - 1];
    state.history.undo();
    ctx.flash(`Undone: ${last.replace(/^\w+: /, '')}.`);
    ctx.rerender();
  },
  flash(text) { state.flash = { step: state.step, text }; },
  go(step) { state.step = step; render({ focusHeading: true }); },
  rerender() { render({ keepFocus: true }); },
  refreshNav() { renderNav(); },
  /** Choose a topic (or null to clear it). */
  setTopic(id) {
    const t = id ? getTopic(id) : null;
    state.topic = t ? t.id : null;
    ctx.flash(t ? `Topic chosen: ${t.title}` : 'Topic cleared.');
    ctx.rerender();
  },
  sections() { return STEPS.map((s) => s.mod.section(ctx)).filter(Boolean); },
  /** Change log with Undo, shared by Collect, Clean and Process. */
  changeLog() {
    const log = state.history ? state.history.log : [];
    return h('section', { class: 'card changelog' },
      h('h2', {}, 'Change log'),
      log.length
        ? h('ol', {}, log.map((l) => h('li', {}, l)))
        : h('p', { class: 'muted' }, 'No changes yet. Every change you make is listed here and can be undone.'),
      button('Undo last change', () => ctx.undo(), { id: 'undo', disabled: log.length ? null : true }));
  },
  /** Nothing to work on yet → a friendly pointer to the Collect step. */
  needData() {
    return h('div', { class: 'card empty' },
      h('p', {}, 'There is no data yet. Load a file or paste your data in step 2, Collect.'),
      button('Go to Collect', () => ctx.go('collect'), { id: 'go-collect' }));
  },
  exportSection,
  download,
};

/** Open printable HTML in a new window and offer a download link (both work offline). */
function download(html, filename, area) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const win = window.open(url, '_blank');
  area.replaceChildren(
    h('a', { href: url, download: filename, class: 'download', id: `dl-${filename.replace(/\W/g, '-')}` }, `Download ${filename}`),
    h('span', { class: 'muted' }, win
      ? ' — the printable page opened in a new window (use Print there to save as PDF).'
      : ' — your browser blocked the new window; use this download link instead.'));
}

function exportSection(stepId, area) {
  const s = STEPS.find((x) => x.id === stepId).mod.section(ctx)
    || { title: 'Topic and question', blocks: [{ heading: 'No topic chosen', note: 'No topic was chosen in the Topic step.' }] };
  download(sectionHTML(s.title, s.blocks), `${stepId}-section.html`, area);
}

export function fullReport() {
  return fullReportHTML(ctx.sections());
}
ctx.fullReport = fullReport;

/* ---------- rendering ---------- */

function renderNav() {
  const nav = document.getElementById('steps');
  let n = 0; // the optional Topic step is not numbered; the six steps keep 1–6
  nav.replaceChildren(...STEPS.map((s) => {
    const num = s.id === 'topic' ? '' : `${++n}. `;
    const st = s.mod.status(ctx);
    return h('li', {},
      h('button', {
        type: 'button', class: `step-btn${state.step === s.id ? ' current' : ''}`, id: `nav-${s.id}`,
        'aria-current': state.step === s.id ? 'step' : null, onclick: () => ctx.go(s.id),
      },
      h('span', { class: `dot ${st}`, 'aria-hidden': 'true' }),
      h('span', { class: 'step-name' }, `${num}${s.label}`),
      h('span', { class: 'sr-only' }, ` (${STATUS_TEXT[st]})`),
      h('span', { class: 'step-status', 'aria-hidden': 'true' }, STATUS_TEXT[st])));
  }));
}

function render({ focusHeading = false, keepFocus = false } = {}) {
  const focusedId = keepFocus && document.activeElement ? document.activeElement.id : null;
  const step = STEPS.find((s) => s.id === state.step);
  const main = document.getElementById('main');
  const exportArea = h('span', { class: 'export-area', id: `export-${step.id}`, 'aria-live': 'polite' });
  const title = h('h1', { tabindex: '-1', id: 'step-title' }, step.mod.TITLE);
  const flash = state.flash && state.flash.step === step.id
    ? h('p', { class: 'flash', role: 'status' }, state.flash.text) : null;
  state.flash = null;
  main.replaceChildren(...[
    h('header', { class: 'step-head' },
      h('div', {}, title, h('p', { class: 'lead' }, step.mod.LEAD)),
      h('div', { class: 'export' },
        button('Export this section', () => exportSection(step.id, exportArea), { id: 'export-btn', class: 'secondary' }),
        exportArea)),
    flash,
    step.mod.render(ctx)].filter(Boolean));
  renderNav();
  if (focusHeading) { title.focus(); window.scrollTo(0, 0); }
  else if (focusedId) {
    const el = document.getElementById(focusedId);
    if (el && !el.disabled) el.focus({ preventScroll: true });
    else title.focus({ preventScroll: true });
  }
}

function start() {
  initPopover();
  document.getElementById('legend-info').replaceChildren(info('check status'));
  render();
  window.__appStarted = true;
  document.documentElement.classList.add('app-ready');
}

start();
