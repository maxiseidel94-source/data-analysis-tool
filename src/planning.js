import { checked } from './check.js';
import { zFor, tFor } from './distributions.js';

const MIN_MARGIN = 0.0001;
const MIN_MSG = 'Margin of error must be at least 0.0001 (±0.01%) — smaller margins need impractically large samples.';

function need(cond, msg) { if (!cond) throw new RangeError(msg); }
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isInt = (x) => isNum(x) && Number.isInteger(x);

function checkConfidence(c) {
  need(isNum(c) && c > 0 && c < 1, 'Confidence must be between 0 and 1 (for example 0.95 for 95%).');
}
function checkMargin(m) {
  need(isNum(m) && m > 0 && m < 1, 'Margin of error must be between 0 and 1 (for example 0.05 for ±5%).');
  need(m >= MIN_MARGIN, MIN_MSG);
}
function checkP(p) {
  need(isNum(p) && p > 0 && p < 1, 'Expected proportion must be between 0 and 1, not including 0 or 1 (for example 0.5 for 50%).');
}
function checkPopulation(N) {
  need(N === null || N === undefined || (isInt(N) && N >= 1),
    'Population size must be a whole number of at least 1 (or left empty if unknown).');
}
function checkN(n) {
  need(isInt(n) && n >= 1, 'Sample size must be a whole number of at least 1.');
}

/** Margin of error from first principles, used by the independent search. */
function moeAt(n, z, sd, N) {
  const fpc = N ? (N === 1 ? 0 : Math.sqrt((N - n) / (N - 1))) : 1;
  return z * sd / Math.sqrt(n) * fpc;
}

/** Smallest integer n (1..cap) whose margin of error is <= target, by integer bisection. */
function searchSampleSize(z, sd, target, N) {
  const ok = (n) => moeAt(n, z, sd, N) <= target * (1 + 1e-12);
  let hi = 1;
  if (N) hi = N; else { while (!ok(hi)) hi *= 2; }
  let lo = 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) hi = mid; else lo = mid + 1;
  }
  return lo;
}

/** Whole numbers must match exactly (tol 0), whatever their size. */
export function compareSampleSize(n, found) {
  return checked(n, found, {
    tol: 0,
    method: 'closed-form formula with finite-population correction',
    checkMethod: 'smallest whole n whose margin of error is within target (search)',
  });
}

function finish(n0, zChecked, sd, margin, N) {
  let n = n0;
  if (N) n = n0 / (1 + (n0 - 1) / N);
  n = Math.ceil(Math.round(n * 1e9) / 1e9);
  if (N) n = Math.min(n, N);
  n = Math.max(n, 1);
  const found = searchSampleSize(zChecked.check, sd, margin, N || null);
  return {
    n, n0: Math.ceil(Math.round(n0 * 1e9) / 1e9), z: zChecked,
    check: compareSampleSize(n, found),
  };
}

export function sampleSizeProportion({ confidence = 0.95, margin = 0.05, p = 0.5, population = null } = {}) {
  checkConfidence(confidence); checkMargin(margin); checkP(p); checkPopulation(population);
  const z = zFor(confidence);
  const n0 = z.value ** 2 * p * (1 - p) / margin ** 2;
  return finish(n0, z, Math.sqrt(p * (1 - p)), margin, population);
}

export function sampleSizeMean({ confidence = 0.95, margin, sd, population = null } = {}) {
  checkConfidence(confidence); checkPopulation(population);
  need(isNum(margin) && margin > 0, 'Margin of error must be a number greater than 0, in the same units as your data (for example 2 points).');
  need(isNum(sd) && sd > 0, 'Standard deviation must be a number greater than 0 (use an estimate from a pilot study or earlier research).');
  need(margin / sd >= MIN_MARGIN, MIN_MSG.replace('Margin of error must be at least 0.0001 (±0.01%)', 'Margin of error must be at least 0.0001 times the standard deviation'));
  const z = zFor(confidence);
  const n0 = (z.value * sd / margin) ** 2;
  return finish(n0, z, sd, margin, population);
}

export function marginOfError({ confidence = 0.95, n, p = 0.5, population = null } = {}) {
  checkConfidence(confidence); checkP(p); checkPopulation(population); checkN(n);
  need(!population || n <= population, 'Sample size cannot be larger than the population.');
  const z = zFor(confidence);
  const fpc = population ? Math.sqrt((population - n) / Math.max(population - 1, 1)) : 1;
  const value = z.value * Math.sqrt(p * (1 - p) / n) * fpc;
  // independent route: variance with FPC folded in, and the check-quantile for z
  const v = population
    ? p * (1 - p) * (population - n) / (Math.max(population - 1, 1) * n)
    : p * (1 - p) / n;
  const check = z.check * Math.sqrt(v);
  return checked(value, check, { tol: 1e-9, method: 'z × √(p(1−p)/n) × finite-population factor', checkMethod: 'same margin with a separately computed z and combined variance' });
}

export function proportionCI({ successes, n, confidence = 0.95 } = {}) {
  checkConfidence(confidence); checkN(n);
  need(isInt(successes) && successes >= 0 && successes <= n, 'Number of successes must be a whole number between 0 and the sample size.');
  const z = zFor(confidence);
  const zz = z.value ** 2, ph = successes / n;
  const denom = 1 + zz / n;
  const center = (ph + zz / (2 * n)) / denom;
  const half = z.value * Math.sqrt(ph * (1 - ph) / n + zz / (4 * n * n)) / denom;
  let lo = Math.max(0, center - half), hi = Math.min(1, center + half);
  if (successes === 0) lo = 0;
  if (successes === n) hi = 1;
  // check: bisection on (ph - q)^2 = z^2 q(1-q)/n
  const f = (q) => (ph - q) ** 2 - zz * q * (1 - q) / n;
  const bisect = (a, b) => { // f(a) >= 0 side at a? find sign change
    const fa = f(a) >= 0;
    for (let i = 0; i < 200; i++) {
      const m = (a + b) / 2;
      if ((f(m) >= 0) === fa) a = m; else b = m;
    }
    return (a + b) / 2;
  };
  const cLo = bisect(0, ph), cHi = bisect(1, ph);
  const meth = 'Wilson score interval (formula)', cm = 'Wilson interval solved by bisection';
  return {
    low: checked(lo, cLo, { tol: 1e-9, method: meth, checkMethod: cm }),
    high: checked(hi, cHi, { tol: 1e-9, method: meth, checkMethod: cm }),
    estimate: ph,
  };
}

export function meanCI({ mean, sd, n, confidence = 0.95 } = {}) {
  checkConfidence(confidence);
  need(isInt(n) && n >= 2, 'Sample size must be a whole number of at least 2 to calculate a confidence interval for a mean.');
  need(isNum(mean), 'Mean must be a number.');
  need(isNum(sd) && sd >= 0, 'Standard deviation must be a number that is 0 or greater.');
  const t = tFor(confidence, n - 1);
  const se = sd / Math.sqrt(n);
  const meth = 'mean ± t × sd/√n', cm = 'same interval using the independently computed t value';
  return {
    low: checked(mean - t.value * se, mean - t.check * se, { tol: 1e-9, method: meth, checkMethod: cm }),
    high: checked(mean + t.value * se, mean + t.check * se, { tol: 1e-9, method: meth, checkMethod: cm }),
  };
}

/**
 * Share `total` over groups (largest-remainder rounding). With known group sizes, `warnings` (plain language)
 * names every group that would get more people than it has; such allocations have `fits: false`.
 */
export function allocate({ total, groups, method = 'proportional' } = {}) {
  need(isInt(total) && total >= 1, 'Total sample size must be a whole number of at least 1.');
  need(Array.isArray(groups) && groups.length >= 1, 'Provide at least one group.');
  need(method === 'proportional' || method === 'equal', 'Method must be "proportional" or "equal".');
  const known = (g) => g.size !== undefined && g.size !== null;
  for (const g of groups) {
    if (method === 'equal' && !known(g)) continue; // equal shares do not need group sizes
    need(isNum(g.size) && g.size > 0, 'Every group needs a size greater than 0.');
  }
  const weights = method === 'equal' ? groups.map(() => 1) : groups.map((g) => g.size);
  const wsum = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((w) => total * w / wsum);
  const n = exact.map(Math.floor);
  let left = total - n.reduce((a, b) => a + b, 0);
  const order = exact.map((e, i) => [e - Math.floor(e), i])
    .sort((a, b) => (b[0] - a[0]) || (a[1] - b[1]));
  for (let k = 0; left > 0; k++, left--) n[order[k % order.length][1]]++;
  const allocations = groups.map((g, i) => ({ name: g.name, n: n[i], exact: exact[i], size: known(g) ? g.size : null, fits: !known(g) || n[i] <= g.size }));
  const warnings = allocations.filter((a) => !a.fits).map((a) =>
    `Group "${a.name}" only has ${a.size} ${a.size === 1 ? 'person' : 'people'} but ${a.n} were assigned – ask everyone in that group (census) and spread the rest over the other groups.`);
  return {
    allocations,
    warnings,
    check: {
      sumOk: n.reduce((a, b) => a + b, 0) === total,
      withinOne: allocations.every((a) => Math.abs(a.n - a.exact) < 1),
    },
  };
}

export function adjustForResponse(n, responseRate) {
  checkN(n);
  need(isNum(responseRate) && responseRate > 0 && responseRate <= 1,
    'Expected response rate must be above 0 and at most 1 (for example 0.4 for 40%).');
  return Math.ceil(Math.round(n / responseRate * 1e9) / 1e9);
}
