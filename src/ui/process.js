// Step 4 · Process: rename, recode, filter, derive.
import { renameColumn, recode, filterRows, deriveColumn } from '../process.js';
import { toNumber } from '../dataset.js';
import { formatNumber } from '../report.js';
import { h, info, field, button, attempt, formError, value, FieldError, remembered, remember, forget } from './dom.js';

/** Clear the given remembered inputs for the re-render after a successful change (kept if it fails). */
function clearing(ids, fn) {
  const saved = ids.map((id) => [id, remembered(id, '')]);
  ids.forEach(forget);
  try { fn(); } catch (e) { saved.forEach(([id, v]) => remember(id, v)); throw e; }
}

export const TITLE = 'Process your data';
export const LEAD = 'Prepare columns for analysis: give them clear names, group answers, keep only the rows you need, or calculate new columns.';

const opts = (ds, pred = () => true) => ds.columns.filter(pred).map((c) => ({ value: c, label: c }));
const show = (v) => (typeof v === 'number' ? formatNumber(v) : String(v));

function form(id, title, term, intro, ...children) {
  return h('section', { class: 'card', id }, h('h2', {}, title, term ? ' ' : null, term ? info(term) : null), h('p', { class: 'muted' }, intro), ...children, formError(id));
}

function renameForm(ctx, ds) {
  const go = () => attempt('ren-form', [[/name|exists/, 'ren-to']], () => {
    const from = value('ren-col');
    const to = value('ren-to');
    clearing(['ren-to'], () => ctx.apply(`Process: renamed “${from}” to “${to.trim()}”`, (x) => renameColumn(x, from, to)));
  });
  return form('ren-form', 'Rename a column', null, 'Short, clear names make tables and reports easier to read.',
    h('div', { class: 'row' },
      field({ id: 'ren-col', label: 'Column', kind: 'select', options: opts(ds) }),
      field({ id: 'ren-to', label: 'New name', inputmode: 'text' })),
    button('Rename', go, { id: 'ren-go', class: 'primary' }));
}

function recodeForm(ctx, ds) {
  const cols = opts(ds);
  const firstText = ds.columns.find((c) => ds.types[c] !== 'number') || cols[0]?.value;
  const sel = remembered('rec-col', firstText);
  const col = ds.columns.includes(sel) ? sel : firstText;
  const distinct = [...new Set(ds.rows.map((r) => r[col]).filter((v) => v !== null && v !== undefined).map(String))]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const shown = distinct.slice(0, 40);
  // Typed new values belong to one column and its current list of values: forget them when either changes,
  // so text typed for column A never shows up (and gets applied) next to column B's values.
  const owner = JSON.stringify([col, shown]);
  if (remembered('rec-owner', owner) !== owner) {
    for (let i = 0; i < 40; i++) forget(`rec-${i}`);
  }
  remember('rec-owner', owner);
  const colField = field({ id: 'rec-col', label: 'Column', kind: 'select', options: cols, value: col });
  colField.querySelector('select').addEventListener('change', () => ctx.rerender());
  const go = () => attempt('rec-form', [], () => {
    const map = {};
    shown.forEach((v, i) => { const nv = value(`rec-${i}`).trim(); if (nv !== '') map[v] = nv; });
    if (!Object.keys(map).length) throw new RangeError('Type a new value next to at least one of the current values.');
    clearing(shown.map((_, i) => `rec-${i}`), () => ctx.apply(`Process: recoded ${Object.keys(map).length} value(s) in “${col}”`, (x) => recode(x, col, map)));
  });
  return form('rec-form', 'Recode values', 'recode', 'Replace answers with new ones, for example “1” → “very unhappy”, or join similar answers into one group. Leave a box empty to keep the value.',
    colField,
    distinct.length > 40 ? h('p', { class: 'muted' }, `This column has ${distinct.length} different values; the first 40 are shown.`) : null,
    ds.types[col] === 'number' && distinct.length > 10 ? h('p', { class: 'muted' }, 'Tip: to group many numbers (like ages), “Calculate a new column → Group numbers into bands” is quicker.') : null,
    h('div', { class: 'recode-grid' }, shown.map((v, i) => field({ id: `rec-${i}`, label: `“${v}” becomes`, inputmode: 'text', value: '' }))),
    button('Apply new values', go, { id: 'rec-go', class: 'primary' }));
}

const OPS = [
  { value: '=', label: 'is equal to' }, { value: '!=', label: 'is not equal to' },
  { value: '>', label: 'is greater than' }, { value: '>=', label: 'is at least' },
  { value: '<', label: 'is less than' }, { value: '<=', label: 'is at most' },
  { value: 'contains', label: 'contains the text' },
];

function filterForm(ctx, ds) {
  const go = () => attempt('flt-form', [[/not a number/, 'flt-value']], () => {
    const col = value('flt-col'), op = value('flt-op'), v = value('flt-value');
    const before = ctx.ds().rows.length;
    const after = filterRows(ctx.ds(), { col, op, value: v }).rows.length;
    if (after === 0) throw new FieldError('flt-value', 'No rows would be left with this filter, so nothing was changed. Check the value.');
    const opText = OPS.find((o) => o.value === op).label;
    ctx.apply(`Process: kept rows where “${col}” ${opText} “${v}” (${after} of ${before} rows)`, (x) => filterRows(x, { col, op, value: v }),
      `Done: ${after} of ${before} rows kept. Undo brings the others back.`);
  });
  return form('flt-form', 'Keep only some rows', 'filter', 'For example: keep only people aged 18 or older. Rows that do not match are set aside (undo brings them back).',
    h('div', { class: 'row' },
      field({ id: 'flt-col', label: 'Column', kind: 'select', options: opts(ds) }),
      field({ id: 'flt-op', label: 'Condition', kind: 'select', options: OPS }),
      field({ id: 'flt-value', label: 'Value', inputmode: 'text' })),
    button('Keep matching rows', go, { id: 'flt-go', class: 'primary' }));
}

const DOPS = [
  { value: 'bin', label: 'Group numbers into bands (for example age groups)' },
  { value: '+', label: 'Add (+)' }, { value: '-', label: 'Subtract (−)' },
  { value: '*', label: 'Multiply (×)' }, { value: '/', label: 'Divide (÷)' },
];

function deriveForm(ctx, ds) {
  const numCols = opts(ds, (c) => ds.types[c] === 'number');
  if (!numCols.length) return form('der-form', 'Calculate a new column', 'derived column', 'There are no number columns to calculate with.');
  const op = remembered('der-op', 'bin');
  const opField = field({ id: 'der-op', label: 'Calculation', kind: 'select', options: DOPS });
  opField.querySelector('select').addEventListener('change', () => ctx.rerender());
  const go = () => attempt('der-form', [[/already exists|name/, 'der-name'], [/group edges/, 'der-bins'], [/not a calculation/, 'der-op']], () => {
    const name = value('der-name').trim();
    const a = value('der-a');
    const o = value('der-op');
    let spec;
    if (o === 'bin') {
      const parts = value('der-bins').split(/[;\s]+|,(?=\s)/).map((s) => s.trim()).filter(Boolean);
      if (!parts.length) throw new FieldError('der-bins', 'Please type the band edges, for example: 18 30 50 65');
      const bins = parts.map((p) => toNumber(p));
      if (bins.some((b) => b === null || Number.isNaN(b))) throw new FieldError('der-bins', 'Every band edge must be a number, for example: 18 30 50 65');
      spec = { op: 'bin', a, bins };
    } else {
      const bSel = value('der-b');
      let b = bSel;
      if (bSel === '__number') {
        b = toNumber(value('der-num'));
        if (b === null || Number.isNaN(b)) throw new FieldError('der-num', 'Please type a number, for example 12 or 0,5.');
      }
      spec = { op: o, a, b };
    }
    clearing(['der-name'], () => ctx.apply(`Process: new column “${name}”`, (x) => deriveColumn(x, name, spec)));
  });
  const bOptions = [{ value: '__number', label: 'a fixed number…' }, ...numCols];
  return form('der-form', 'Calculate a new column', 'derived column', 'Make a new column from existing numbers. The original columns stay as they are.',
    h('div', { class: 'row' },
      field({ id: 'der-name', label: 'Name of the new column', inputmode: 'text' }),
      opField,
      field({ id: 'der-a', label: op === 'bin' ? 'Column to group' : 'First column', kind: 'select', options: numCols })),
    op === 'bin'
      ? field({ id: 'der-bins', label: 'Band edges (lowest first)', inputmode: 'text', hint: 'For example “18 30 50 65” gives the bands 18–29, 30–49, 50–64 and 65+. Values below the first edge stay empty.' })
      : h('div', { class: 'row' },
        field({ id: 'der-b', label: 'Second value', kind: 'select', options: bOptions }),
        field({ id: 'der-num', label: 'Fixed number (if chosen)' })),
    button('Create column', go, { id: 'der-go', class: 'primary' }));
}

function columnsCard(ds) {
  const label = { number: 'numbers', text: 'text', date: 'dates' };
  return h('section', { class: 'card' }, h('h2', {}, 'Columns now'),
    h('p', {}, `${ds.rows.length} rows. `, ds.columns.map((c) => `${c} (${label[ds.types[c]]})`).join(' · ')));
}

export function render(ctx) {
  const ds = ctx.ds();
  if (!ds) return ctx.needData();
  return h('div', { class: 'cards' },
    renameForm(ctx, ds), recodeForm(ctx, ds), filterForm(ctx, ds), deriveForm(ctx, ds), columnsCard(ds), ctx.changeLog());
}

export function section(ctx) {
  const title = '4 · Process your data';
  const ds = ctx.ds();
  if (!ds) return { title, blocks: [{ heading: 'No data', note: 'No data was loaded, so nothing was processed.' }] };
  const changes = ctx.state.history.log.filter((l) => l.startsWith('Process:'));
  return {
    title,
    blocks: [
      { heading: 'Changes made', rows: changes.map((l, i) => [`${i + 1}`, l.replace(/^Process: /, '')]), note: changes.length ? null : 'No processing changes were made.' },
      { heading: 'Columns after processing', rows: [['Rows', ds.rows.length], ['Columns', ds.columns.map(show).join(', ')]] },
    ],
  };
}

export function status(ctx) {
  if (!ctx.ds()) return 'empty';
  return ctx.state.history.log.some((l) => l.startsWith('Process:')) ? 'done' : 'empty';
}
