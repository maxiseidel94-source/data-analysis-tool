import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describe, frequencies, crosstab, groupMeans, quantile } from '../src/analyze.js';
import { meanCI, proportionCI } from '../src/planning.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('quantile is re-exported', () => {
  assert.equal(quantile([1, 2, 3, 4], 0.5), 2.5);
});
test('describe known values', () => {
  const d = describe([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.equal(d.n, 8);
  assert.equal(d.mean.value, 5);
  assert.equal(d.mean.ok, true);
  near(d.sd.value, 2.13808993);
  assert.equal(d.sd.ok, true);
  assert.equal(d.median.value, 4.5);
  assert.equal(d.median.ok, true);
  assert.equal(d.q1, 4);
  assert.equal(d.q3, 5.5);
  assert.equal(d.min, 2);
  assert.equal(d.max, 9);
});
test('describe ignores missing', () => {
  const d = describe([1, null, 3]);
  assert.equal(d.n, 2);
  assert.equal(d.missing, 1);
  assert.equal(d.mean.value, 2);
});
test('describe counts non-numeric text as missing, never coerces', () => {
  const d = describe([1, 'abc', '5', 3, NaN, Infinity, undefined]);
  assert.equal(d.n, 2);
  assert.equal(d.missing, 5);
  assert.equal(d.mean.value, 2);
});
test('describe large offset stays accurate', () => {
  const d = describe([1e9 + 4, 1e9 + 7, 1e9 + 13, 1e9 + 16]);
  near(d.sd.value, 5.477226, 1e-5);
  assert.equal(d.sd.ok, true);
  assert.equal(d.mean.value, 1e9 + 10);
  assert.equal(d.mean.ok, true);
});
test('describe edge sizes', () => {
  const e = describe([]);
  assert.equal(e.n, 0);
  assert.equal(e.mean, null); assert.equal(e.sd, null); assert.equal(e.median, null);
  assert.equal(e.min, null); assert.equal(e.q1, null); assert.equal(e.q3, null); assert.equal(e.max, null);
  const o = describe([7]);
  assert.equal(o.n, 1);
  assert.equal(o.mean.value, 7);
  assert.equal(o.sd, null);
  assert.equal(o.median.value, 7);
  assert.equal(o.q1, 7); assert.equal(o.q3, 7);
  assert.equal(describe([null, 'x']).n, 0);
});
test('describe does not mutate input', () => {
  const v = [3, 1, 2];
  describe(v);
  assert.deepEqual(v, [3, 1, 2]);
});
test('describe median odd count, unsorted', () => {
  const d = describe([9, 1, 5, 3, 7]);
  assert.equal(d.median.value, 5);
  assert.equal(d.median.ok, true);
});

test('frequencies', () => {
  const f = frequencies(['a', 'b', 'a', null, 'c', 'b', 'a', 'c'], 0.95);
  assert.deepEqual(f.rows.map(r => [r.value, r.count]), [['a', 3], ['b', 2], ['c', 2]]);
  assert.equal(f.missing, 1);
  near(f.rows[0].percent, 3 / 7 * 100, 1e-9);
  assert.equal(f.percentCheck.ok, true);
  near(f.percentCheck.value, 100, 1e-9);
  const ci = proportionCI({ successes: 3, n: 7, confidence: 0.95 });
  assert.equal(f.rows[0].ci.low.value, ci.low.value);
  assert.equal(f.rows[0].ci.high.value, ci.high.value);
});
test('frequencies groups 1 and "1", ties by first appearance, empty input', () => {
  const f = frequencies([2, 1, '1', 2, 3]);
  assert.deepEqual(f.rows.map(r => [r.value, r.count]), [['2', 2], ['1', 2], ['3', 1]]);
  const e = frequencies([null]);
  assert.deepEqual(e.rows, []);
  assert.equal(e.missing, 1);
});

const ds = {
  columns: ['g', 'h', 'x'],
  types: { g: 'text', h: 'text', x: 'number' },
  rows: [
    { g: 'A', h: 'u', x: 1 }, { g: 'A', h: 'v', x: 2 }, { g: 'B', h: 'u', x: 4 },
    { g: 'B', h: 'u', x: 6 }, { g: 'B', h: null, x: 5 }, { g: null, h: 'v', x: 9 },
    { g: 'C', h: 'v', x: 'abc' },
  ],
};
test('crosstab', () => {
  const c = crosstab(ds, 'g', 'h');
  assert.deepEqual(c.rows, ['A', 'B', 'C']);
  assert.deepEqual(c.cols, ['u', 'v']);
  assert.deepEqual(c.counts, [[1, 1], [2, 0], [0, 1]]);
  assert.equal(c.totalCheck, true);
  near(c.rowPercents[0][0], 50); near(c.rowPercents[1][0], 100);
});
test('crosstab natural sort numbers and zero rows', () => {
  const d = { columns: ['a', 'b'], types: {}, rows: [{ a: 10, b: 'x' }, { a: 2, b: 'x' }, { a: 1, b: 'y' }] };
  assert.deepEqual(crosstab(d, 'a', 'b').rows, ['1', '2', '10']);
  const empty = crosstab({ columns: ['a', 'b'], types: {}, rows: [] }, 'a', 'b');
  assert.deepEqual(empty.counts, []);
  assert.equal(empty.totalCheck, true);
});
test('groupMeans', () => {
  const r = groupMeans(ds, 'g', 'x', 0.95);
  assert.deepEqual(r.map(g => g.group), ['A', 'B', 'C']);
  const b = r[1];
  assert.equal(b.n, 3);
  near(b.mean.value, 5);
  near(b.sd.value, 1);
  const ci = meanCI({ mean: 5, sd: 1, n: 3, confidence: 0.95 });
  near(b.ci.low.value, ci.low.value, 1e-9);
  near(b.ci.high.value, ci.high.value, 1e-9);
  assert.equal(r[0].n, 2);
  assert.equal(r[2].n, 0);
  assert.equal(r[2].mean, null);
  assert.equal(r[2].ci, null);
});
test('groupMeans single value group has no sd/ci', () => {
  const d = { columns: ['g', 'x'], types: {}, rows: [{ g: 'A', x: 3 }, { g: 'B', x: 1 }, { g: 'B', x: 2 }] };
  const r = groupMeans(d, 'g', 'x');
  assert.equal(r[0].sd, null); assert.equal(r[0].ci, null);
  assert.equal(r[0].mean.value, 3);
  assert.ok(r[1].ci);
});
test('frequencies checks are ok for normal, empty and all-null input', () => {
  for (const v of [['a', 'b', 'a', null], [], [null, null]]) {
    const f = frequencies(v);
    assert.equal(f.percentCheck.ok, true, JSON.stringify(v));
    assert.equal(f.countCheck.ok, true, JSON.stringify(v));
  }
  assert.equal(frequencies(['a', 'b', 'a', null]).countCheck.value, 3);
  assert.equal(frequencies([null, null]).percentCheck.value, 0);
});
