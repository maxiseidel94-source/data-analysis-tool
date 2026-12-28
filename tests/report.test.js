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

test('numeric without Checked → not checked; text without Checked → no badge', () => {
  const html = sectionHTML('T', [{ heading: 'H', rows: [['n', 42], ['s', '3,5x'], ['t', 'hello'], ['u', '12.5']] }], D);
  const n = (html.match(/not checked/g) || []).length;
  assert.equal(n, 2); // 42 and '12.5'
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
