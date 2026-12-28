import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalCdf, normalQuantile, tCdf, tQuantile, zFor, tFor,
  normalQuantileCheck, tQuantileCheck } from '../src/distributions.js';
import { checked } from '../src/check.js';

const ref = JSON.parse(readFileSync(new URL('./fixtures/reference.json', import.meta.url)));
const close = (a, b, tol = 1e-7) =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test('normalQuantile matches SciPy', () => {
  for (const [p, q] of ref.norm_ppf) { close(normalQuantile(p), q, 1e-12); close(normalQuantileCheck(p), q, 1e-6); }
});
test('normalCdf matches SciPy', () => {
  for (const [x, c] of ref.norm_cdf) close(normalCdf(x), c);
});
test('tQuantile matches SciPy (primary and check)', () => {
  for (const [p, df, q] of ref.t_ppf) { close(tQuantile(p, df), q); close(tQuantileCheck(p, df), q, 1e-6); }
});
test('tCdf matches SciPy', () => {
  for (const [x, df, c] of ref.t_cdf) close(tCdf(x, df), c);
});
test('zFor / tFor', () => {
  const z = zFor(0.95);
  close(z.value, 1.959964, 1e-6); assert.equal(z.ok, true);
  close(tFor(0.95, 10).value, 2.228139, 1e-6); assert.equal(tFor(0.95, 10).ok, true);
  for (const df of [1, 2, 3, 5, 30, 100]) assert.equal(tFor(0.95, df).ok, true, `df ${df}`);
  assert.equal(tFor(0.99, 1).ok, true);
});
test('quantiles are inverse of cdf and symmetric', () => {
  for (const p of [1e-8, 0.001, 0.03, 0.3, 0.7, 0.97, 0.999]) {
    close(normalQuantile(p), -normalQuantile(1 - p), 1e-7) // 1-p loses digits for tiny p;
    close(normalCdf(normalQuantile(p)), p, 1e-12);
    for (const df of [1, 2, 7, 60]) close(tCdf(tQuantile(p, df), df), p, 1e-10);
  }
});
test('edge cases', () => {
  assert.equal(normalQuantile(0), -Infinity);
  assert.equal(normalQuantile(1), Infinity);
  assert.throws(() => zFor(1), (e) => e instanceof RangeError && /between/.test(e.message));
  assert.throws(() => zFor(0), (e) => e instanceof RangeError && /between/.test(e.message));
  assert.throws(() => tFor(0.95, 0), RangeError);
});
test('checked()', () => {
  const c = checked(1, 1 + 1e-9, { method: 'a', checkMethod: 'b' });
  assert.deepEqual(c, { value: 1, check: 1 + 1e-9, ok: true, method: 'a', checkMethod: 'b' });
  assert.equal(checked(1, 1.1, {}).ok, false);
  assert.equal(checked(0, 1e-9, {}).ok, true);
  assert.equal(checked(NaN, 1, {}).ok, false);
});
