import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quantile } from '../src/quantile.js';

test('quantile type 7', () => {
  assert.equal(quantile([1, 2, 3, 4, 100], 0.25), 2);
  assert.equal(quantile([1, 2, 3, 4, 100], 0.75), 4);
  const s = [2, 4, 4, 4, 5, 5, 7, 9];
  assert.equal(quantile(s, 0.25), 4);
  assert.equal(quantile(s, 0.5), 4.5);
  assert.equal(quantile(s, 0.75), 5.5);
  assert.equal(quantile([7], 0.3), 7);
  assert.equal(quantile(s, 0), 2);
  assert.equal(quantile(s, 1), 9);
});
test('quantile rejects bad input', () => {
  assert.throws(() => quantile([], 0.5), RangeError);
  assert.throws(() => quantile([1], -0.1), RangeError);
  assert.throws(() => quantile([1], 1.1), RangeError);
  assert.throws(() => quantile([1], NaN), RangeError);
});
