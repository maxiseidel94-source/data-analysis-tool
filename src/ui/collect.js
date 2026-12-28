// Step 2 · Collect: load CSV/Excel or pasted data, preview, adjust column types.
import { parseCSVReport, fromRowsReport, fromWorkbookReport, toNumber, numberConvention } from '../dataset.js';
import { nonNumericReport } from '../clean.js';
import { formatNumber } from '../report.js';
import { h, info, field, button, attempt, formError, FieldError, value, setError, clearErrors } from './dom.js';

export const TITLE = 'Collect your data';
export const LEAD = 'Load a CSV or Excel file, or paste a table. Your data stays on this computer – nothing is uploaded.';

const PREVIEW_ROWS = 50;
const TYPES = [{ value: 'number', label: 'Numbers' }, { value: 'text', label: 'Text' }, { value: 'date', label: 'Dates' }];

/** Text → Dataset plus plain-language warnings. */
function fromText(text) {
  const r = parseCSVReport(text);
  const d = fromRowsReport(r.rows);
  return { ds: d.dataset, warnings: [...r.warnings, ...d.warnings] };
}

async function readFile(file) {
  const lower = file.name.toLowerCase();
  if (/\.(xlsx|xlsm|xls|ods)$/.test(lower)) {
    if (!window.XLSX) throw new Error('The Excel reader could not be loaded. Save the sheet as CSV and load that instead.');
    const d = fromWorkbookReport(window.XLSX, await file.arrayBuffer());
    return { ds: d.dataset, warnings: d.warnings };
  }
  const buf = await file.arrayBuffer();
  let text = new TextDecoder('utf-8').decode(buf);
  const extra = [];
  if (text.includes('\uFFFD')) {
    text = new TextDecoder('windows-1252').decode(buf);
    extra.push('The file is not saved as UTF-8, so it was read as Western European (Windows) text. Check that letters like ä, ö, ü and ß look right in the preview.');
  }
  const r = fromText(text);
  return { ds: r.ds, warnings: [...extra, ...r.warnings] };
}

/** Plain-language findings shown right after loading. */
function findings(ds, parseWarnings) {
  const out = [...parseWarnings];
  if (!ds.columns.length) out.push('No columns were found. Check that the first row holds the column names.');
  else if (!ds.rows.length) out.push('Only column names were found – there are no data rows.');
  for (const [col, f] of Object.entries(nonNumericReport(ds))) {
    out.push(`Column “${col}” holds numbers, but ${f.count} value${f.count === 1 ? ' is' : 's are'} not a number (for example “${f.examples.join('”, “')}”). ` +
      'They are left out of calculations. You can turn them into missing values in step 3, Clean.');
  }
  return out;
}

function accept(ctx, ds, name, warnings) {
  if (!ds.columns.length) throw new RangeError('The data seems to be empty. Please check the file or the pasted text.');
  ctx.setData(ds, { name, warnings });
  ctx.flash(`Loaded ${ds.rows.length} rows and ${ds.columns.length} columns from ${name}.`);
  ctx.rerender();
}

/** Re-read a column as another type (values that do not fit stay as text, so nothing is lost). */
function setType(ds, col, type) {
  const conv = numberConvention(ds.rows.map((r) => r[col])).convention ?? undefined;
  const rows = ds.rows.map((r) => {
    const v = r[col];
    if (v === null || v === undefined) return { ...r };
    let nv;
    if (type === 'number') { const n = toNumber(String(v), conv); nv = n === null ? null : Number.isNaN(n) ? String(v) : n; }
    else nv = typeof v === 'number' ? formatNumber(v, { decimals: 10 }) : String(v);
    return { ...r, [col]: nv };
  });
  return { columns: [...ds.columns], rows, types: { ...ds.types, [col]: type } };
}

function cell(v) {
  if (v === null || v === undefined) return h('td', { class: 'missing' }, h('span', { 'aria-hidden': 'true' }, '–'), h('span', { class: 'sr-only' }, 'missing'));
  return h('td', { class: typeof v === 'number' ? 'num' : null }, typeof v === 'number' ? formatNumber(v, { decimals: 6 }) : String(v));
}

function preview(ctx) {
  const ds = ctx.ds();
  const head = h('tr', {}, h('th', { scope: 'col' }, '#'), ds.columns.map((c, i) => {
    const id = `type-${i}`;
    const sel = h('select', { id, class: 'type-select' }, TYPES.map((t) => h('option', { value: t.value }, t.label)));
    sel.value = ds.types[c];
    sel.addEventListener('change', () => {
      attempt('collect-preview', [], () => ctx.apply(`Collect: column “${c}” read as ${sel.value === 'number' ? 'numbers' : sel.value === 'date' ? 'dates' : 'text'}`, (d) => setType(d, c, sel.value)));
    });
    return h('th', { scope: 'col' }, h('div', { class: 'col-name' }, c), h('label', { for: id, class: 'sr-only' }, `Type of column ${c}`), sel);
  }));
  const body = ds.rows.slice(0, PREVIEW_ROWS).map((r, i) => h('tr', {}, h('td', { class: 'rownum' }, String(i + 1)), ds.columns.map((c) => cell(r[c]))));
  return h('section', { class: 'card', id: 'collect-preview' },
    h('h2', {}, `Preview (first ${Math.min(PREVIEW_ROWS, ds.rows.length)} of ${ds.rows.length} rows)`),
    h('p', { class: 'muted' }, 'Check that the columns look right. Change a column’s type if it was guessed wrongly ', info('data type'), '. Empty cells (–) are missing values ', info('missing value'), '.'),
    h('div', { class: 'table-wrap preview' }, h('table', { class: 'grid' }, h('thead', {}, head), h('tbody', {}, body))),
    formError('collect-preview'));
}

export function render(ctx) {
  const loadErr = (msg) => { clearErrors(document.getElementById('load-form')); setError('load-form', msg); };
  const fileInput = h('input', { type: 'file', id: 'file', accept: '.csv,.txt,.tsv,.xlsx,.xlsm,.xls,.ods', 'aria-describedby': 'file-hint load-form-err' });
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    try {
      const r = await readFile(f);
      attempt('load-form', [], () => accept(ctx, r.ds, f.name, r.warnings));
    } catch (e) {
      loadErr(`This file could not be read: ${e.message}`);
    }
  });
  const usePaste = () => attempt('load-form', [], () => {
    const text = value('paste');
    if (!text.trim()) throw new FieldError('paste', 'Please paste some data first (for example copied from Excel).');
    const r = fromText(text);
    accept(ctx, r.ds, 'pasted data', r.warnings);
  });
  const src = ctx.state.source;
  const ds = ctx.ds();
  const warnings = ds ? findings(ds, src.warnings) : [];
  return h('div', {},
    h('section', { class: 'card', id: 'load-form' },
      h('h2', {}, 'Load data'),
      ds ? h('p', { class: 'note-box' }, 'Loading new data replaces the current data and its change log.') : null,
      h('div', { class: 'field' },
        h('div', { class: 'label-row' }, h('label', { for: 'file' }, 'Choose a file from this computer')),
        fileInput,
        h('p', { class: 'hint', id: 'file-hint' }, 'CSV (also with semicolons and decimal commas) or Excel (.xlsx). The first row should hold the column names.')),
      h('p', { class: 'or' }, 'or'),
      field({ id: 'paste', label: 'Paste a table (for example copied from Excel)', kind: 'textarea', rows: 5, placeholder: 'Age;Gender;Satisfaction\n34;female;4' }),
      button('Use pasted data', usePaste, { id: 'paste-btn', class: 'secondary' }),
      formError('load-form')),
    ds ? h('section', { class: 'card summary' },
      h('h2', {}, 'What was loaded'),
      h('p', {}, `${ds.rows.length} rows and ${ds.columns.length} columns from “${src.name}”.`),
      warnings.length
        ? h('div', { class: 'warn-box', role: 'alert', id: 'load-warnings' },
          h('h3', {}, '⚠ Please check'),
          h('ul', {}, warnings.map((w) => h('li', {}, w))))
        : h('p', { class: 'ok-text' }, '✓ No problems found while reading the data.')) : null,
    ds ? preview(ctx) : null,
    ds ? ctx.changeLog() : null);
}

export function section(ctx) {
  const ds = ctx.ds();
  if (!ds) return { title: '2 · Collect your data', blocks: [{ heading: 'No data loaded', note: 'No data was loaded in the Collect step.' }] };
  const label = { number: 'numbers', text: 'text', date: 'dates' };
  const warnings = findings(ds, ctx.state.source.warnings);
  return {
    title: '2 · Collect your data',
    blocks: [
      {
        heading: 'Data loaded',
        rows: [
          ['Source', ctx.state.source.name],
          ['Rows (current)', ds.rows.length],
          ['Columns (current)', ds.columns.length],
          ...ds.columns.map((c) => [`Column “${c}”`, label[ds.types[c]]]),
        ],
        note: 'Row and column counts are read directly from the data.',
      },
      ...(warnings.length
        ? [{ heading: 'Problems to check', rows: warnings.map((w, i) => [`${i + 1}`, w]) }] : []),
    ],
  };
}

export function status(ctx) {
  if (!ctx.ds()) return 'empty';
  return findings(ctx.ds(), ctx.state.source.warnings).length ? 'warn' : 'done';
}
