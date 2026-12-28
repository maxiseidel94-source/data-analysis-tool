// Step 5 · Analyse: summaries, frequency tables with bar charts, crosstabs, group means.
import { describe, frequencies, crosstab, groupMeans } from '../analyze.js';
import { formatNumber } from '../report.js';
import { checked } from '../check.js';
import { h, info, field, button, attempt, formError, showBlocks, value, scaleChecked } from './dom.js';
import { topicBanner } from './topics.js';

export const TITLE = 'Analyse your data';
export const LEAD = 'Pick a column to summarise it, or two columns to compare them. Every result is kept for the report.';

const CONF = [{ value: '0.95', label: '95 % (usual)' }, { value: '0.9', label: '90 %' }, { value: '0.99', label: '99 %' }];
const pctLabel = (c) => `${formatNumber(c * 100)} %`;
const opts = (ds, pred = () => true) => ds.columns.filter(pred).map((c) => ({ value: c, label: c }));

function describeBlock(ds, col) {
  const d = describe(ds.rows.map((r) => r[col]));
  if (d.n === 0) throw new RangeError(`Column “${col}” has no numbers to summarise. Try “Count the answers” instead.`);
  return {
    heading: `Summary of “${col}”`,
    rows: [
      ['Number of values used', d.n],
      ['Missing or not a number', d.missing],
      ['Average (mean)', d.mean.value, d.mean],
      ['Standard deviation', d.sd ? d.sd.value : 'needs at least 2 values', d.sd || undefined],
      ['Smallest', d.min],
      ['Lower quartile (25 % are below)', d.q1],
      ['Median (middle value)', d.median.value, d.median],
      ['Upper quartile (75 % are below)', d.q3],
      ['Largest', d.max],
    ],
  };
}

function frequencyBlock(ds, col, confidence) {
  const f = frequencies(ds.rows.map((r) => r[col]), confidence);
  if (!f.rows.length) throw new RangeError(`Column “${col}” has no answers to count.`);
  return {
    heading: `Answers in “${col}”`,
    chart: f.rows.map((r) => ({ label: r.value, percent: r.percent })),
    table: {
      head: ['Answer', 'Count', 'Percent (rounded)', `${pctLabel(confidence)} range from (%)`, 'to (%)'],
      rows: f.rows.map((r) => [r.value, r.count, Math.round(r.percent * 10) / 10, scaleChecked(r.ci.low, 100), scaleChecked(r.ci.high, 100)]),
    },
    rows: [
      ['Answers counted', f.countCheck.value, f.countCheck],
      ['Percentages add up to', f.percentCheck.value, f.percentCheck],
      ['Missing', f.missing],
    ],
    note: 'The range is the confidence interval for each percentage (Wilson method).',
  };
}

function crosstabBlocks(ds, a, b) {
  if (a === b) throw new RangeError('Please pick two different columns.');
  const t = crosstab(ds, a, b);
  if (!t.rows.length) throw new RangeError('There are no rows where both columns have a value.');
  const total = t.counts.flat().reduce((s, x) => s + x, 0);
  return [{
    heading: `“${a}” by “${b}”`,
    table: {
      caption: 'Counts',
      head: [`${a} \\ ${b}`, ...t.cols],
      rows: t.rows.map((r, i) => [r, ...t.counts[i]]),
    },
    rows: [
      ['People counted in the table', total, {
        value: total, check: t.totalCheck ? total : NaN, ok: t.totalCheck,
        method: 'sum over rows', checkMethod: 'sum over columns and number of pairs',
      }],
    ],
    note: 'Rows where either column is missing are left out.',
  }, {
    heading: `“${a}” by “${b}” – row percentages`,
    table: {
      caption: 'Percent of each row (rounded to 1 decimal)',
      head: [`${a} \\ ${b}`, ...t.cols, 'Row total (%)'],
      rows: t.rows.map((r, i) => {
        const pcts = t.rowPercents[i];
        const rowCount = t.counts[i].reduce((s, x) => s + x, 0);
        const sum = pcts.reduce((s, x) => s + x, 0);
        return [r, ...pcts.map((x) => Math.round(x * 10) / 10),
          checked(sum, rowCount > 0 ? 100 : 0, { tol: 1e-9, method: 'sum of the row percentages', checkMethod: 'expected 100' })];
      }),
    },
  }];
}

function groupBlock(ds, g, v, confidence) {
  if (g === v) throw new RangeError('Please pick two different columns.');
  const res = groupMeans(ds, g, v, confidence);
  if (!res.length) throw new RangeError(`Column “${g}” has no groups.`);
  if (res.every((r) => r.n === 0)) throw new RangeError(`Column “${v}” has no numbers to average.`);
  const small = res.filter((r) => r.n < 5).map((r) => r.group);
  return {
    heading: `Average “${v}” by “${g}”`,
    table: {
      head: ['Group', 'People', 'Average', 'Standard deviation', `${pctLabel(confidence)} range from`, 'to'],
      rows: res.map((r) => [r.group, r.n, r.mean || '–', r.sd || '–', r.ci ? r.ci.low : '–', r.ci ? r.ci.high : '–']),
    },
    note: (small.length ? `⚠ Small groups (fewer than 5 people): ${small.join(', ')} – their results are unreliable and could identify people. ` : '') +
      'The range is the confidence interval for each group average.',
  };
}

const KIND_TEXT = { describe: 'summary', freq: 'count of answers', cross: 'crosstab', means: 'average by group' };

/**
 * Results are stored as their inputs ({kind, cols, conf}) and recalculated from the current data
 * every time they are shown or exported, so they never go stale after cleaning or processing.
 * Returns {blocks} or {problem} (plain text) when the result can no longer be recalculated.
 */
export function recompute(ds, spec) {
  const gone = ds ? spec.cols.find((c) => !ds.columns.includes(c)) : spec.cols[0];
  if (gone !== undefined) return { problem: `This ${KIND_TEXT[spec.kind]} can't be recalculated because the column “${gone}” no longer exists – run it again.` };
  try {
    if (spec.kind === 'describe') return { blocks: [describeBlock(ds, spec.cols[0])] };
    if (spec.kind === 'freq') return { blocks: [frequencyBlock(ds, spec.cols[0], spec.conf)] };
    if (spec.kind === 'cross') return { blocks: crosstabBlocks(ds, spec.cols[0], spec.cols[1]) };
    return { blocks: [groupBlock(ds, spec.cols[0], spec.cols[1], spec.conf)] };
  } catch (e) {
    return { problem: `This ${KIND_TEXT[spec.kind]} (${spec.cols.join(' / ')}) can't be recalculated with the current data: ${e.message}` };
  }
}

function resultCard(ctx, key, spec) {
  const r = recompute(ctx.ds(), spec);
  const box = h('div', { class: 'result' });
  if (r.blocks) showBlocks(box, r.blocks);
  else box.append(h('p', { class: 'warn-box stale' }, `⚠ ${r.problem}`));
  return h('article', { class: 'card result-card' }, box,
    button('Remove this result', () => { ctx.state.analysisResults.delete(key); ctx.rerender(); },
      { class: 'link', 'aria-label': `Remove result: ${r.blocks ? r.blocks[0].heading : spec.cols.join(' / ')}` }));
}

export function render(ctx) {
  const ds = ctx.ds();
  if (!ds) return h('div', {}, topicBanner(ctx), ctx.needData());
  const keep = (spec) => {
    const r = recompute(ctx.ds(), spec);
    if (r.problem) throw new RangeError(r.problem.replace(/^This .*?: /, ''));
    const key = `${spec.kind}:${spec.cols.join(':')}:${spec.conf ?? ''}`;
    ctx.state.analysisResults.delete(key);
    ctx.state.analysisResults.set(key, spec);
    ctx.flash(`Added: ${r.blocks[0].heading}.`);
    ctx.rerender();
  };
  const all = opts(ds);
  const num = opts(ds, (c) => ds.types[c] === 'number');
  const firstText = ds.columns.find((c) => ds.types[c] !== 'number') || ds.columns[0];
  const one = h('section', { class: 'card', id: 'one-form' },
    h('h2', {}, 'One column'),
    h('div', { class: 'row' },
      field({ id: 'an-col', label: 'Column', kind: 'select', options: all }),
      field({ id: 'an-conf', label: 'How sure (for ranges)', term: 'confidence level', kind: 'select', options: CONF })),
    h('div', { class: 'buttons' },
      button('Summary of numbers', () => attempt('one-form', [], () => {
        keep({ kind: 'describe', cols: [value('an-col')] });
      }), { id: 'an-describe', class: 'primary' }),
      button('Count the answers', () => attempt('one-form', [], () => {
        keep({ kind: 'freq', cols: [value('an-col')], conf: Number(value('an-conf')) });
      }), { id: 'an-freq', class: 'primary' })),
    h('p', { class: 'muted' }, 'Summary: average ', info('mean'), ', median ', info('median'), ', quartiles ', info('quartile'), ', standard deviation ', info('standard deviation'),
      '. Counting gives a frequency table ', info('frequency table'), ' with a bar chart.'),
    formError('one-form'));
  const two = h('section', { class: 'card', id: 'two-form' },
    h('h2', {}, 'Compare two columns'),
    h('div', { class: 'row' },
      field({ id: 'an-a', label: 'Rows: column', kind: 'select', options: all, value: firstText }),
      field({ id: 'an-b', label: 'Columns: column', kind: 'select', options: all, value: ds.columns.find((c) => ds.types[c] !== 'number' && c !== firstText) || ds.columns[1] })),
    button('Make a crosstab', () => attempt('two-form', [], () => {
      keep({ kind: 'cross', cols: [value('an-a'), value('an-b')] });
    }), { id: 'an-cross', class: 'primary' }),
    ' ', info('crosstab'),
    num.length ? h('div', { class: 'row group-means' },
      field({ id: 'an-g', label: 'Groups from column', kind: 'select', options: all, value: firstText }),
      field({ id: 'an-v', label: 'Average of column', kind: 'select', options: num })) : null,
    num.length ? button('Average by group', () => attempt('two-form', [], () => {
      keep({ kind: 'means', cols: [value('an-g'), value('an-v')], conf: Number(value('an-conf')) });
    }), { id: 'an-means', class: 'primary' }) : null,
    formError('two-form'));
  const results = [...ctx.state.analysisResults.entries()].reverse();
  return h('div', { class: 'cards' }, topicBanner(ctx), one, two,
    h('h2', { class: 'results-title' }, results.length ? `Results (${results.length}, newest first)` : 'Results will appear here'),
    h('div', { id: 'an-results' }, results.map(([k, b]) => resultCard(ctx, k, b))));
}

export function section(ctx) {
  const blocks = [];
  const skipped = [];
  for (const spec of ctx.state.analysisResults.values()) {
    const r = recompute(ctx.ds(), spec);
    if (r.blocks) blocks.push(...r.blocks); else skipped.push(r.problem);
  }
  if (skipped.length) blocks.push({ heading: 'Analyses left out', note: skipped.map((p) => `Skipped: ${p}`).join('\n') });
  return {
    title: '5 · Analyse your data',
    blocks: blocks.length ? blocks : [{ heading: 'No analyses yet', note: 'Nothing was analysed.' }],
  };
}

export function status(ctx) {
  return ctx.state.analysisResults.size ? 'done' : 'empty';
}
