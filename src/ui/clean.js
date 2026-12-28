// Step 3 · Clean: duplicates, missing values, outliers, tidy text, privacy.
import {
  findDuplicates, removeRows, missingReport, nonNumericReport, fillMissing, findOutliers, tidyText,
  privacyScan, maskColumn, dropColumn, smallGroupWarnings,
} from '../clean.js';
import { recode } from '../process.js';
import { toNumber } from '../dataset.js';
import { formatNumber } from '../report.js';
import { h, info, field, button, attempt, formError, showBlocks, value, remembered } from './dom.js';

export const TITLE = 'Clean your data';
export const LEAD = 'Find and fix common problems. Nothing changes until you press a button, and every change can be undone.';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const show = (v) => (typeof v === 'number' ? formatNumber(v) : String(v));
const cols = (ds, pred = () => true) => ds.columns.filter(pred).map((c) => ({ value: c, label: c }));

function cardWith(id, title, term, ...children) {
  return h('section', { class: 'card', id }, h('h2', {}, title, ' ', info(term)), ...children, formError(id));
}

function duplicatesCard(ctx, ds) {
  const d = findDuplicates(ds);
  return cardWith('dup-card', 'Duplicate rows', 'duplicate',
    d.length
      ? h('p', { class: 'finding warn-text', id: 'dup-finding' }, `⚠ Found ${plural(d.length, 'row that repeats', 'rows that repeat')} an earlier row exactly: row ${d.map((i) => i + 1).join(', ')}.`)
      : h('p', { class: 'finding ok-text', id: 'dup-finding' }, '✓ No duplicate rows found.'),
    d.length ? button(`Fix: remove ${plural(d.length, 'duplicate row', 'duplicate rows')}`, () => attempt('dup-card', [], () =>
      ctx.apply(`Clean: removed ${plural(d.length, 'duplicate row', 'duplicate rows')}`, (x) => removeRows(x, findDuplicates(x)))), { id: 'dup-fix', class: 'primary' }) : null);
}

function missingCard(ctx, ds) {
  const rep = missingReport(ds);
  const withGaps = ds.columns.filter((c) => rep[c].missing > 0);
  const box = h('div', { class: 'result' });
  showBlocks(box, [{
    heading: 'Missing values per column',
    table: { head: ['Column', 'Missing', 'Percent (rounded)'], rows: ds.columns.map((c) => [c, rep[c].missing, Math.round(rep[c].percent * 10) / 10]) },
  }]);
  const nn = nonNumericReport(ds);
  const nnItems = Object.entries(nn).map(([c, f]) => h('li', {},
    `Column “${c}”: ${plural(f.count, 'value is', 'values are')} not a number (for example “${f.examples.join('”, “')}”). `,
    button(`Treat as missing`, () => attempt('miss-card', [], () => {
      const map = {};
      for (const r of ctx.ds().rows) { const v = r[c]; if (v !== null && v !== undefined && !isNum(v)) map[String(v)] = null; }
      ctx.apply(`Clean: non-numbers in “${c}” treated as missing`, (x) => recode(x, c, map));
    }), { class: 'secondary small', id: `nn-fix-${ds.columns.indexOf(c)}` })));
  const fill = () => attempt('miss-card', [[/value to fill in|is not a number/, 'miss-value'], [/no numbers|no values/, 'miss-col']], () => {
    const col = value('miss-col');
    const how = value('miss-how');
    const v = value('miss-value');
    if (how === 'value' && !v.trim()) throw new RangeError('Please type the value to fill in.');
    const label = { mean: 'the average', median: 'the median', mode: 'the most common value', value: `“${v}”` }[how];
    const typed = how === 'value' && ds.types[col] === 'number' ? toNumber(v) : v;
    if (how === 'value' && ds.types[col] === 'number' && !Number.isFinite(typed)) throw new RangeError(`“${v}” is not a number, but column “${col}” holds numbers.`);
    ctx.apply(`Clean: gaps in “${col}” filled with ${label}`, (x) => fillMissing(x, col, how, typed));
  });
  return cardWith('miss-card', 'Missing values', 'missing value',
    box,
    nnItems.length ? h('div', { class: 'warn-box' }, h('h3', {}, '⚠ Text found in number columns'), h('ul', {}, nnItems)) : null,
    withGaps.length
      ? h('div', { class: 'fix-form' },
        h('p', { class: 'muted' }, 'Often it is best to leave gaps alone: they are simply left out of the calculations. Fill them only if you have a good reason.'),
        field({ id: 'miss-col', label: 'Column with gaps', kind: 'select', options: withGaps.map((c) => ({ value: c, label: `${c} (${rep[c].missing} missing)` })) }),
        field({ id: 'miss-how', label: 'Fill the gaps with', kind: 'select', options: [
          { value: 'median', label: 'the median (middle value) – numbers only' },
          { value: 'mean', label: 'the average – numbers only' },
          { value: 'mode', label: 'the most common value' },
          { value: 'value', label: 'a value I type' },
        ] }),
        field({ id: 'miss-value', label: 'Value to fill in (only for “a value I type”)', inputmode: 'text' }),
        button('Fix: fill the gaps', fill, { id: 'miss-fix', class: 'primary' }))
      : h('p', { class: 'ok-text' }, '✓ No missing values.'));
}

function outlierCard(ctx, ds) {
  const numCols = ds.columns.filter((c) => ds.types[c] === 'number');
  if (!numCols.length) return cardWith('out-card', 'Unusual values (outliers)', 'outlier', h('p', { class: 'muted' }, 'There are no number columns to check.'));
  const firstWith = numCols.find((c) => findOutliers(ds, c).indices.length) || numCols[0];
  const sel = remembered('out-col', firstWith);
  const col = numCols.includes(sel) ? sel : firstWith;
  const o = findOutliers(ds, col);
  const box = h('div', { class: 'result' });
  if (o.low !== null) {
    showBlocks(box, [{
      heading: `Outlier check for “${col}”`,
      rows: [['Lowest usual value', o.low], ['Highest usual value', o.high], ['Unusual values found', o.indices.length]],
      note: 'Rule: values more than 1.5 times the spread of the middle half (IQR) beyond the quartiles count as unusual.',
    }]);
  }
  const colField = field({ id: 'out-col', label: 'Column to check', kind: 'select', options: cols(ds, (c) => numCols.includes(c)), value: col });
  colField.querySelector('select').addEventListener('change', () => ctx.rerender());
  return cardWith('out-card', 'Unusual values (outliers)', 'outlier',
    colField,
    o.low === null ? h('p', { class: 'muted' }, 'This column has no numbers.') : box,
    o.indices.length
      ? h('div', {},
        h('p', { class: 'finding warn-text', id: 'out-finding' }, `⚠ ${plural(o.indices.length, 'unusual value', 'unusual values')}: ` +
          o.indices.slice(0, 20).map((i) => `row ${i + 1} (${show(ds.rows[i][col])})`).join(', ') + (o.indices.length > 20 ? ' …' : '')),
        h('p', { class: 'muted' }, 'Look at these values first: they may be typing errors, or real but rare cases. Remove them only if they are mistakes.'),
        button(`Fix: remove ${plural(o.indices.length, 'row', 'rows')} with unusual “${col}”`, () => attempt('out-card', [], () =>
          ctx.apply(`Clean: removed ${plural(o.indices.length, 'row', 'rows')} with unusual “${col}”`, (x) => removeRows(x, findOutliers(x, col).indices))), { id: 'out-fix', class: 'primary' }))
      : (o.low === null ? null : h('p', { class: 'ok-text', id: 'out-finding' }, '✓ No unusual values in this column.')));
}

function tidyCard(ctx, ds) {
  const textCols = ds.columns.filter((c) => ds.types[c] === 'text');
  if (!textCols.length) return cardWith('tidy-card', 'Tidy text', 'tidy text', h('p', { class: 'muted' }, 'There are no text columns.'));
  const counts = Object.fromEntries(textCols.map((c) => {
    const t = tidyText(ds, c);
    return [c, ds.rows.filter((r, i) => r[c] !== t.rows[i][c]).length];
  }));
  const firstWith = textCols.find((c) => counts[c] > 0) || textCols[0];
  const sel = remembered('tidy-col', firstWith);
  const col = textCols.includes(sel) ? sel : firstWith;
  const t = tidyText(ds, col);
  const examples = [];
  ds.rows.forEach((r, i) => {
    const a = r[col], b = t.rows[i][col];
    if (a !== b && examples.length < 5 && !examples.some(([x]) => x === a)) examples.push([a, b]);
  });
  const colField = field({ id: 'tidy-col', label: 'Column', kind: 'select', options: textCols.map((c) => ({ value: c, label: `${c}${counts[c] ? ` (${counts[c]} to tidy)` : ''}` })), value: col });
  colField.querySelector('select').addEventListener('change', () => ctx.rerender());
  return cardWith('tidy-card', 'Tidy text', 'tidy text',
    h('p', { class: 'muted' }, 'Removes extra spaces and makes spellings that differ only in capital letters the same.'),
    colField,
    counts[col]
      ? h('div', {},
        h('p', { class: 'finding warn-text' }, `⚠ ${plural(counts[col], 'value', 'values')} would change, for example: ` + examples.map(([a, b]) => `“${a}” → “${b}”`).join(', ')),
        button(`Fix: tidy “${col}”`, () => attempt('tidy-card', [], () => ctx.apply(`Clean: tidied text in “${col}”`, (x) => tidyText(x, col))), { id: 'tidy-fix', class: 'primary' }))
      : h('p', { class: 'ok-text' }, '✓ Nothing to tidy in this column.'));
}

/** A column counts as masked when every value looks like "Person N" (derived from the data, so undo stays correct). */
const isMasked = (ds, col) => ds.rows.every((r) => r[col] === null || r[col] === undefined || /^Person \d+$/.test(String(r[col])));
const openFindings = (ds) => privacyScan(ds).filter((f) => !isMasked(ds, f.column));

/** Mask or remove any column, for personal data the automatic check missed. */
function anyColumnControl(ctx, ds) {
  if (!ds.columns.length) return null;
  const f = field({ id: 'priv-any-col', label: 'Mask or remove any column (for personal data the check missed)', kind: 'select', options: ds.columns.map((c) => ({ value: c, label: c })) });
  const col = () => f.querySelector('select').value;
  return h('div', { class: 'priv-any' }, f,
    button('Mask (replace with Person 1, 2, …)', () => attempt('priv-card', [], () => { const c = col(); ctx.apply(`Clean: masked personal data in “${c}”`, (x) => maskColumn(x, c)); }), { id: 'priv-any-mask', class: 'secondary' }),
    ' ', info('mask'), ' ',
    button('Remove this column', () => attempt('priv-card', [], () => { const c = col(); ctx.apply(`Clean: removed column “${c}” (personal data)`, (x) => dropColumn(x, c)); }), { id: 'priv-any-drop', class: 'secondary' }));
}

function privacyCard(ctx, ds) {
  const found = privacyScan(ds);
  const textCols = ds.columns.filter((c) => ds.types[c] !== 'number' && !found.some((f) => f.column === c));
  const sgSel = remembered('sg-col', textCols[0]);
  const sgCol = textCols.includes(sgSel) ? sgSel : textCols[0];
  let sg = null;
  if (sgCol) {
    const warn = smallGroupWarnings(ds, sgCol);
    const f = field({ id: 'sg-col', label: 'Check a grouping column for very small groups', term: 'small group warning', kind: 'select', options: textCols.map((c) => ({ value: c, label: c })), value: sgCol });
    f.querySelector('select').addEventListener('change', () => ctx.rerender());
    sg = h('div', { class: 'small-groups' }, f,
      warn.length
        ? h('p', { class: 'finding warn-text', id: 'sg-finding' }, `⚠ Groups with fewer than 5 people in “${sgCol}”: ` + warn.map((w) => `${show(w.value)} (${w.count})`).join(', ') +
          '. Results for these groups could reveal who someone is – combine them with other groups or do not report them separately.')
        : h('p', { class: 'ok-text', id: 'sg-finding' }, `✓ Every group in “${sgCol}” has at least 5 people.`));
  }
  return cardWith('priv-card', 'Privacy check', 'privacy/personal data',
    found.length
      ? h('ul', { class: 'privacy-list', id: 'priv-list' }, found.map((f) => {
        const i = ds.columns.indexOf(f.column);
        const masked = isMasked(ds, f.column);
        return h('li', {},
          masked
            ? h('p', { class: 'ok-text' }, `✓ “${f.column}” is masked: the values were replaced by Person 1, Person 2, … You can still remove the column.`)
            : h('p', { class: 'warn-text' }, `⚠ “${f.column}”: ${f.reason}`),
          masked ? null : button('Mask (replace with Person 1, 2, …)', () => attempt('priv-card', [], () => ctx.apply(`Clean: masked personal data in “${f.column}”`, (x) => maskColumn(x, f.column))), { id: `mask-${i}`, class: 'secondary' }),
          masked ? null : [' ', info('mask'), ' '],
          button('Remove this column', () => attempt('priv-card', [], () => ctx.apply(`Clean: removed column “${f.column}” (personal data)`, (x) => dropColumn(x, f.column))), { id: `drop-${i}`, class: 'secondary' }));
      }))
      : h('p', { class: 'ok-text', id: 'priv-list' }, '✓ No obvious personal data found by column name or pattern — please check yourself.'),
    anyColumnControl(ctx, ds),
    sg);
}

export function render(ctx) {
  const ds = ctx.ds();
  if (!ds) return ctx.needData();
  return h('div', { class: 'cards' },
    duplicatesCard(ctx, ds), missingCard(ctx, ds), outlierCard(ctx, ds), tidyCard(ctx, ds), privacyCard(ctx, ds),
    ctx.changeLog());
}

export function section(ctx) {
  const title = '3 · Clean your data';
  const ds = ctx.ds();
  if (!ds) return { title, blocks: [{ heading: 'No data', note: 'No data was loaded, so nothing was cleaned.' }] };
  const changes = ctx.state.history.log.filter((l) => l.startsWith('Clean:'));
  const rep = missingReport(ds);
  const priv = openFindings(ds);
  return {
    title,
    blocks: [
      { heading: 'Changes made', rows: changes.map((l, i) => [`${i + 1}`, l.replace(/^Clean: /, '')]), note: changes.length ? null : 'No cleaning changes were made.' },
      {
        heading: 'State of the data now',
        rows: [
          ['Rows', ds.rows.length],
          ['Duplicate rows left', findDuplicates(ds).length],
          ['Columns that may hold personal data', priv.length ? priv.map((p) => p.column).join(', ') : 'none found'],
        ],
        table: { head: ['Column', 'Missing', 'Percent (rounded)'], rows: ds.columns.map((c) => [c, rep[c].missing, Math.round(rep[c].percent * 10) / 10]) },
      },
    ],
  };
}

export function status(ctx) {
  const ds = ctx.ds();
  if (!ds) return 'empty';
  return openFindings(ds).length || findDuplicates(ds).length ? 'warn' : 'done';
}
