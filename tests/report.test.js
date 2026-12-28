import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sectionHTML, fullReportHTML, escapeHTML, formatNumber } from '../src/report.js';
import { GLOSSARY, explain } from '../src/help.js';
import { checked } from '../src/check.js';

const D = { date: '2026-12-28' };

test('escapeHTML escapes special chars', () => {
  assert.equal(escapeHTML('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.equal(escapeHTML(null), '');
});

test('<script> in value, label, heading, note, title is escaped', () => {
  const s = '<script>alert(1)</script>';
  const html = sectionHTML(s, [{ heading: s, rows: [[s, s]], note: s }], D);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('checked ok row shows ✓ with methods and check value', () => {
  const c = checked(1.96, 1.9600001, { method: 'inverse', checkMethod: 'bisection' });
  const html = sectionHTML('T', [{ heading: 'H', rows: [['z', c.value, c]] }], D);
  assert.ok(html.includes('✓ checked'));
  assert.ok(html.includes('inverse') && html.includes('bisection'));
  assert.ok(!html.includes('⚠'));
});

test('⚠ appears when ok:false', () => {
  const c = checked(1, 2, { method: 'a', checkMethod: 'b' });
  const html = sectionHTML('T', [{ heading: 'H', rows: [['x', c.value, c]] }], D);
  assert.ok(html.includes('⚠ check disagrees'));
  assert.ok(!html.includes('✓ checked'));
});

test('number without Checked → not checked; any string (even "12.5") → shown as-is, no badge', () => {
  const html = sectionHTML('T', [{ heading: 'H', rows: [['n', 42], ['s', '3,5x'], ['t', 'hello'], ['u', '12.5']] }], D);
  const n = (html.match(/not checked/g) || []).length;
  assert.equal(n, 1); // only the real number 42; strings are text
});
test('text that looks like a number is never reformatted', async () => {
  const { blocksHTML } = await import('../src/report.js');
  const html = blocksHTML([{ heading: 'H', rows: [['code', '0x10'], ['zero', '007']],
    table: { head: ['Answer', 'Count'], rows: [['007', 1], ['7', 2], ['0x10', 3], ['1e3', 4], [12.5, 5]] } }]);
  assert.ok(html.includes('<th scope="row">007</th>') && html.includes('<th scope="row">7</th>'));
  assert.ok(html.includes('<th scope="row">0x10</th>') && html.includes('<th scope="row">1e3</th>'));
  assert.ok(html.includes('<th scope="row">12.5</th>'));
  assert.ok(html.includes('<td>0x10</td>') && html.includes('<td>007</td>'));
  assert.ok(!html.includes('>16<') && !html.includes('>1000<'));
});

test('section has date, tool name, title', () => {
  const html = sectionHTML('My Title', [], D);
  assert.ok(html.includes('2026-12-28'));
  assert.ok(html.includes('Data Analysis Tool'));
  assert.ok(html.includes('My Title'));
});

test('default date is ISO today', () => {
  const html = sectionHTML('T', []);
  assert.match(html, /\d{4}-\d{2}-\d{2}/);
});

test('fullReportHTML contains every section, intro, print css, no external resources', () => {
  const html = fullReportHTML([
    { title: 'Plan', blocks: [{ heading: 'a', rows: [['x', 1]] }] },
    { title: 'Clean <b>', blocks: [] },
  ], D);
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('Plan') && html.includes('Clean &lt;b&gt;'));
  assert.ok(html.includes('How to read this report'));
  assert.ok(html.includes('✓') && html.includes('⚠') && html.includes('not checked'));
  assert.ok(html.includes('@media print') && html.includes('page-break'));
  assert.ok(!/(src|href)\s*=\s*["']https?:/i.test(html));
  assert.ok(!/<link|<script/i.test(html));
});

test('formatNumber', () => {
  assert.equal(formatNumber(1.5), '1.5');
  assert.equal(formatNumber(3), '3');
  assert.equal(formatNumber(1.23456789), '1.2346');
  assert.equal(formatNumber(1234567.5), '1234567.5');
  assert.equal(formatNumber(0.1 + 0.2), '0.3');
  assert.equal(formatNumber(1.23456, { decimals: 2 }), '1.23');
  assert.equal(formatNumber(2, { decimals: 2 }), '2');
  assert.equal(formatNumber(null), '–');
  assert.equal(formatNumber(undefined), '–');
  assert.equal(formatNumber(NaN), 'not available');
  assert.equal(formatNumber(Infinity), 'Infinity');
  assert.equal(formatNumber(-0.00001), '0');
});

test('report uses formatNumber for numeric values', () => {
  const html = sectionHTML('T', [{ heading: 'H', rows: [['x', 1.23456789]] }], D);
  assert.ok(html.includes('1.2346'));
});

test('glossary has required terms with short entries', () => {
  const req = ['confidence level', 'margin of error', 'sample size', 'population', 'finite population correction',
    'confidence interval', 'standard deviation', 'median', 'quartile', 'outlier', 'stratified sample', 'response rate',
    'check status', 'missing value', 'duplicate', 'recode', 'crosstab', 'cluster sample', 'simple random sample',
    'census', 'convenience sample', 'privacy/personal data', 'small group warning'];
  for (const t of req) {
    assert.ok(GLOSSARY[t], t);
    assert.ok(GLOSSARY[t].length < 400, t);
  }
  assert.ok(GLOSSARY['margin of error'].includes('±5%'));
});

test('explain is case-insensitive with fallback', () => {
  assert.equal(explain('Margin Of Error'), GLOSSARY['margin of error']);
  assert.equal(explain('  MEDIAN '), GLOSSARY['median']);
  assert.equal(explain('zzz'), 'No explanation yet.');
  assert.equal(explain(undefined), 'No explanation yet.');
});

test('badgeHTML follows the badge rule (full and compact)', async () => {
  const { badgeHTML } = await import('../src/report.js');
  const ok = checked(2, 2, { method: 'a', checkMethod: 'b' });
  const bad = checked(1, 2, { method: 'a', checkMethod: 'b' });
  assert.ok(badgeHTML(2, ok).includes('✓ checked'));
  assert.ok(badgeHTML(1, bad).includes('⚠ check disagrees'));
  assert.ok(badgeHTML(5).includes('not checked'));
  assert.equal(badgeHTML('text'), '');
  assert.equal(badgeHTML('12.5'), '');
  assert.ok(badgeHTML(2, ok, { compact: true }).includes('✓'));
  assert.ok(badgeHTML(1, bad, { compact: true }).includes('⚠'));
});

test('table blocks: Checked cells get ✓/⚠, plain numbers are declared not checked, content escaped', async () => {
  const { blocksHTML } = await import('../src/report.js');
  const ok = checked(0.25, 0.25, { method: 'a', checkMethod: 'b' });
  const html = blocksHTML([{ heading: 'H', table: { head: ['Answer', 'Count', 'Low'], rows: [['<x>', 3, ok]] } }]);
  assert.ok(html.includes('&lt;x&gt;') && !html.includes('<x>'));
  assert.ok(html.includes('✓'));
  assert.ok(html.includes('not checked'));
  const onlyChecked = blocksHTML([{ heading: 'H', table: { head: ['A', 'B'], rows: [['a', ok]] } }]);
  assert.ok(!onlyChecked.includes('not checked'));
});

test('barChartSVG is accessible, escaped and clamps widths', async () => {
  const { barChartSVG } = await import('../src/report.js');
  const svg = barChartSVG([{ label: 'Ja <b>', percent: 60 }, { label: 'Nein', percent: 140 }], { title: 'Q1' });
  assert.ok(svg.startsWith('<svg') && svg.includes('role="img"'));
  assert.ok(svg.includes('aria-label="Q1: Ja &lt;b&gt; 60%, Nein 140%"'));
  assert.ok(!svg.includes('<b>'));
  assert.ok(svg.includes('width="300.0"')); // 140% clamped to the full bar width
  assert.ok(svg.includes('60%'));
});

test('sections can carry a chart', () => {
  const html = sectionHTML('T', [{ heading: 'H', chart: [{ label: 'A', percent: 50 }] }], D);
  assert.ok(html.includes('<svg') && html.includes('50%'));
});

test('glossary explains the extra terms the screens use', () => {
  for (const t of ['expected proportion', 'mean', 'existing records', 'z value', 'frequency table', 'mask', 'proportional allocation', 'equal allocation', 'filter', 'derived column', 'tidy text', 'data type'])
    assert.notEqual(explain(t), 'No explanation yet.', t);
});
