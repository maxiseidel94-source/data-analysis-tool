import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renameColumn, recode, filterRows, deriveColumn } from '../src/process.js';

const clone = x => structuredClone(x);
const mk = (columns, rows, types) => ({ columns, rows, types: types ?? Object.fromEntries(columns.map(c => [c, 'text'])) });

test('renameColumn keeps order, updates rows and types, no mutation', () => {
  const ds = mk(['a', 'b', 'c'], [{ a: 1, b: 'x', c: null }], { a: 'number', b: 'text', c: 'text' });
  const before = clone(ds);
  const out = renameColumn(ds, 'b', 'beta');
  assert.deepEqual(out.columns, ['a', 'beta', 'c']);
  assert.deepEqual(out.rows, [{ a: 1, beta: 'x', c: null }]);
  assert.deepEqual(out.types, { a: 'number', beta: 'text', c: 'text' });
  assert.deepEqual(ds, before);
});
test('renameColumn errors', () => {
  const ds = mk(['a', 'b'], [{ a: 1, b: 2 }]);
  assert.throws(() => renameColumn(ds, 'a', 'b'), e => e instanceof RangeError && /b/.test(e.message));
  assert.throws(() => renameColumn(ds, 'a', '  '), RangeError);
  assert.throws(() => renameColumn(ds, 'zzz', 'q'), e => e instanceof RangeError && /zzz/.test(e.message));
});

test('recode replaces mapped values, keeps others and nulls, no mutation', () => {
  const ds = mk(['g'], [{ g: 'm' }, { g: 'f' }, { g: null }, { g: 'x' }]);
  const before = clone(ds);
  const out = recode(ds, 'g', { m: 'Male', f: 'Female' });
  assert.deepEqual(out.rows.map(r => r.g), ['Male', 'Female', null, 'x']);
  assert.equal(out.types.g, 'text');
  assert.deepEqual(ds, before);
});
test('recode matches numbers by String() and re-detects number type', () => {
  const ds = mk(['s'], [{ s: 'low' }, { s: 'high' }, { s: null }, { s: 'low' }]);
  const out = recode(ds, 's', { low: '1', high: '2' });
  assert.deepEqual(out.rows.map(r => r.s), [1, 2, null, 1]);
  assert.equal(out.types.s, 'number');
  const ds2 = mk(['n'], [{ n: 1 }, { n: 2 }], { n: 'number' });
  const out2 = recode(ds2, 'n', { 1: 'one', 2: 'two' });
  assert.deepEqual(out2.rows.map(r => r.n), ['one', 'two']);
  assert.equal(out2.types.n, 'text');
  assert.throws(() => recode(ds, 'nope', {}), e => e instanceof RangeError && /nope/.test(e.message));
});
test('recode ignores inherited keys like constructor', () => {
  const ds = mk(['g'], [{ g: 'constructor' }]);
  assert.equal(recode(ds, 'g', {}).rows[0].g, 'constructor');
});

const nums = mk(['v', 't'], [{ v: 5, t: 'Apple' }, { v: 10, t: ' apple ' }, { v: null, t: null }, { v: 'abc', t: 'Pear' }, { v: 15, t: 'pineapple' }], { v: 'number', t: 'text' });
test('filterRows numeric ops exclude non-numeric, accept numeric strings', () => {
  const before = clone(nums);
  assert.deepEqual(filterRows(nums, { col: 'v', op: '>', value: 5 }).rows.map(r => r.v), [10, 15]);
  assert.deepEqual(filterRows(nums, { col: 'v', op: '>=', value: '5' }).rows.map(r => r.v), [5, 10, 15]);
  assert.deepEqual(filterRows(nums, { col: 'v', op: '<', value: 10 }).rows.map(r => r.v), [5]);
  assert.deepEqual(filterRows(nums, { col: 'v', op: '<=', value: 10 }).rows.map(r => r.v), [5, 10]);
  assert.deepEqual(nums, before);
});
test('filterRows = and != trim, ignore case; null handling', () => {
  assert.equal(filterRows(nums, { col: 't', op: '=', value: 'APPLE' }).rows.length, 2);
  const ne = filterRows(nums, { col: 't', op: '!=', value: 'apple' });
  assert.deepEqual(ne.rows.map(r => r.t), [null, 'Pear', 'pineapple']);
  assert.deepEqual(filterRows(nums, { col: 'v', op: '=', value: 5 }).rows.map(r => r.v), [5]);
});
test('filterRows contains', () => {
  assert.deepEqual(filterRows(nums, { col: 't', op: 'contains', value: 'APPLE' }).rows.map(r => r.t), ['Apple', ' apple ', 'pineapple']);
});
test('filterRows errors and keeps columns/types', () => {
  assert.throws(() => filterRows(nums, { col: 'v', op: '??', value: 1 }), RangeError);
  assert.throws(() => filterRows(nums, { col: 'q', op: '=', value: 1 }), e => e instanceof RangeError && /q/.test(e.message));
  const out = filterRows(nums, { col: 'v', op: '>', value: 0 });
  assert.deepEqual(out.columns, nums.columns);
  assert.deepEqual(out.types, nums.types);
});

const d = mk(['a', 'b'], [{ a: 6, b: 3 }, { a: 1, b: 0 }, { a: null, b: 2 }, { a: 'x', b: 2 }], { a: 'number', b: 'number' });
test('deriveColumn arithmetic with columns and constants', () => {
  const before = clone(d);
  assert.deepEqual(deriveColumn(d, 's', { op: '+', a: 'a', b: 'b' }).rows.map(r => r.s), [9, 1, null, null]);
  assert.deepEqual(deriveColumn(d, 'm', { op: '-', a: 'a', b: 'b' }).rows.map(r => r.m), [3, 1, null, null]);
  assert.deepEqual(deriveColumn(d, 'p', { op: '*', a: 'a', b: 2 }).rows.map(r => r.p), [12, 2, null, null]);
  const q = deriveColumn(d, 'q', { op: '/', a: 'a', b: 'b' });
  assert.deepEqual(q.rows.map(r => r.q), [2, null, null, null]);
  assert.deepEqual(q.columns, ['a', 'b', 'q']);
  assert.equal(q.types.q, 'number');
  assert.deepEqual(deriveColumn(d, 'z', { op: '/', a: 'a', b: 0 }).rows.map(r => r.z), [null, null, null, null]);
  assert.deepEqual(d, before);
});
test('deriveColumn errors', () => {
  assert.throws(() => deriveColumn(d, 'a', { op: '+', a: 'a', b: 1 }), e => e instanceof RangeError && /a/.test(e.message));
  assert.throws(() => deriveColumn(d, 'n', { op: '+', a: 'nope', b: 1 }), e => e instanceof RangeError && /nope/.test(e.message));
  assert.throws(() => deriveColumn(d, 'n', { op: '^', a: 'a', b: 1 }), RangeError);
});
test('deriveColumn bin labels', () => {
  const ds = mk(['age'], [{ age: 18 }, { age: 29 }, { age: 30 }, { age: 59 }, { age: 60 }, { age: 99 }, { age: 5 }, { age: null }, { age: 'x' }], { age: 'number' });
  const out = deriveColumn(ds, 'grp', { op: 'bin', a: 'age', bins: [18, 30, 60] });
  assert.deepEqual(out.rows.map(r => r.grp), ['18–29', '18–29', '30–59', '30–59', '60+', '60+', null, null, null]);
  assert.equal(out.types.grp, 'text');
  const f = deriveColumn(mk(['x'], [{ x: 0.5 }, { x: 2 }], { x: 'number' }), 'b', { op: 'bin', a: 'x', bins: [0, 1.5, 3] });
  assert.deepEqual(f.rows.map(r => r.b), ['0 to <1.5', '1.5 to <3']);
  assert.throws(() => deriveColumn(ds, 'g', { op: 'bin', a: 'age', bins: [30, 18] }), RangeError);
  assert.throws(() => deriveColumn(ds, 'g', { op: 'bin', a: 'age', bins: [] }), RangeError);
  assert.deepEqual(deriveColumn(ds, 'g', { op: 'bin', a: 'age', bins: [18] }).rows[0].g, '18+');
});
