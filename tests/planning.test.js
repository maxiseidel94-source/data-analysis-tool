import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleSizeProportion, sampleSizeMean, marginOfError, proportionCI,
  meanCI, allocate, adjustForResponse, compareSampleSize } from '../src/planning.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test('sampleSizeProportion known values, all checked', () => {
  assert.equal(sampleSizeProportion({}).n, 385);
  assert.equal(sampleSizeProportion({ population: 1000 }).n, 278);
  assert.equal(sampleSizeProportion({ population: 10000 }).n, 370);
  assert.equal(sampleSizeProportion({ confidence: 0.99, margin: 0.03 }).n, 1844);
  for (const o of [{}, { population: 1000 }, { population: 10000 }, { confidence: 0.99, margin: 0.03 }]) {
    const r = sampleSizeProportion(o);
    assert.equal(r.check.ok, true);
    assert.equal(r.z.ok, true);
  }
});
test('fpc never exceeds population', () => {
  const r = sampleSizeProportion({ population: 50 });
  assert.ok(r.n <= 50);
  assert.equal(r.n, 45);
  assert.equal(r.check.ok, true);
  assert.equal(sampleSizeProportion({ population: 1 }).n, 1);
});
test('sampleSizeMean', () => {
  const r = sampleSizeMean({ margin: 2, sd: 10 });
  assert.equal(r.n, 97);
  assert.equal(r.check.ok, true);
  const f = sampleSizeMean({ margin: 2, sd: 10, population: 100 });
  assert.ok(f.n <= 100);
  assert.equal(f.check.ok, true);
});
test('marginOfError', () => {
  const m = marginOfError({ n: 385 });
  near(m.value, 0.04995, 1e-4);
  assert.equal(m.ok, true);
  const f = marginOfError({ n: 278, population: 1000 });
  assert.ok(f.value <= 0.05);
  assert.equal(f.ok, true);
  assert.equal(marginOfError({ n: 50, population: 50 }).value, 0);
});
test('proportionCI Wilson', () => {
  const r = proportionCI({ successes: 45, n: 100 });
  near(r.low.value, 0.3561, 5e-5); near(r.high.value, 0.5476, 5e-5);
  assert.equal(r.low.ok, true); assert.equal(r.high.ok, true);
  assert.equal(r.estimate, 0.45);
});
test('wilson edge cases', () => {
  const a = proportionCI({ successes: 0, n: 20 });
  assert.equal(a.low.value, 0); near(a.high.value, 0.1611, 5e-5);
  const b = proportionCI({ successes: 20, n: 20 });
  assert.equal(b.high.value, 1); near(b.low.value, 0.8389, 5e-5);
  for (const r of [a, b]) for (const k of ['low', 'high']) {
    assert.ok(Number.isFinite(r[k].value)); assert.equal(r[k].ok, true);
    assert.ok(r[k].value >= 0 && r[k].value <= 1);
  }
});
test('meanCI', () => {
  const r = meanCI({ mean: 50, sd: 10, n: 25 });
  near(r.low.value, 45.872, 5e-4); near(r.high.value, 54.128, 5e-4);
  assert.equal(r.low.ok, true); assert.equal(r.high.ok, true);
});
test('allocate', () => {
  const r = allocate({ total: 100, groups: [{ name: 'A', size: 500 }, { name: 'B', size: 300 }, { name: 'C', size: 200 }] });
  assert.deepEqual(r.allocations.map(a => a.n), [50, 30, 20]);
  assert.equal(r.check.sumOk, true); assert.equal(r.check.withinOne, true);
  const s = allocate({ total: 10, groups: [1, 2, 3].map(i => ({ name: 'g' + i, size: 1 })) });
  assert.equal(s.allocations.reduce((t, a) => t + a.n, 0), 10);
  for (const a of s.allocations) assert.ok(a.n === 3 || a.n === 4);
  const e = allocate({ total: 10, groups: [{ name: 'a', size: 900 }, { name: 'b', size: 100 }], method: 'equal' });
  assert.deepEqual(e.allocations.map(a => a.n), [5, 5]);
  assert.equal(e.check.sumOk, true);
});
test('allocate warns when a group gets more people than it has', () => {
  const e = allocate({ total: 100, groups: [{ name: 'A', size: 10 }, { name: 'B', size: 1000 }], method: 'equal' });
  assert.deepEqual(e.allocations.map(a => a.n), [50, 50]);
  assert.deepEqual(e.allocations.map(a => a.fits), [false, true]);
  assert.equal(e.warnings.length, 1);
  assert.equal(e.warnings[0], 'Group "A" only has 10 people but 50 were assigned – ask everyone in that group (census) and spread the rest over the other groups.');
  const ok = allocate({ total: 100, groups: [{ name: 'A', size: 500 }, { name: 'B', size: 300 }] });
  assert.deepEqual(ok.warnings, []);
  assert.ok(ok.allocations.every(a => a.fits));
  const p = allocate({ total: 10, groups: [{ name: 'x', size: 2 }, { name: 'y', size: 3 }] });
  assert.equal(p.warnings.length, 2);
  // equal allocation without known sizes: nothing to compare against, no warnings
  const u = allocate({ total: 10, groups: [{ name: 'a' }, { name: 'b', size: null }], method: 'equal' });
  assert.deepEqual(u.allocations.map(a => a.n), [5, 5]);
  assert.deepEqual(u.warnings, []);
  assert.throws(() => allocate({ total: 10, groups: [{ name: 'a' }] }), RangeError);
});
test('adjustForResponse', () => {
  assert.equal(adjustForResponse(385, 0.4), 963);
  assert.equal(adjustForResponse(100, 1), 100);
});
test('invalid inputs throw plain-language RangeError', () => {
  const bad = [
    () => sampleSizeProportion({ margin: 0 }),
    () => sampleSizeProportion({ p: 1.5 }),
    () => sampleSizeProportion({ population: 0 }),
    () => sampleSizeProportion({ confidence: 1 }),
    () => sampleSizeMean({ margin: 2, sd: 0 }),
    () => marginOfError({ n: 0 }),
    () => marginOfError({ n: 60, population: 50 }),
    () => proportionCI({ successes: 5, n: 0 }),
    () => proportionCI({ successes: 25, n: 20 }),
    () => meanCI({ mean: 1, sd: 1, n: 1 }),
    () => allocate({ total: 0, groups: [{ name: 'a', size: 1 }] }),
    () => allocate({ total: 5, groups: [] }),
    () => adjustForResponse(385, 0),
    () => adjustForResponse(385, 1.2),
  ];
  for (const f of bad) assert.throws(f, (e) => e instanceof RangeError && e.message.length > 20);
  assert.throws(() => sampleSizeProportion({ margin: 0 }), /Margin of error must be between 0 and 1/);
});
test('sample-size check is exact even for huge n', () => {
  assert.equal(compareSampleSize(1e12, 1e12).ok, true);
  assert.equal(compareSampleSize(1e12, 1e12 + 1).ok, false);
  assert.equal(compareSampleSize(385, 386).ok, false);
  const r = sampleSizeProportion({ margin: 0.0001 });
  assert.equal(r.check.ok, true);
  assert.equal(r.check.value, r.check.check);
});
test('tiny margins are rejected', () => {
  assert.throws(() => sampleSizeProportion({ margin: 0.00001 }), (e) => e instanceof RangeError && /at least 0\.0001/.test(e.message));
  assert.throws(() => sampleSizeMean({ margin: 0.0001, sd: 10 }), RangeError);
});
