// Descriptive statistics, frequency tables, crosstabs and group means. Pure module.
// Every headline number is computed two independent ways (see `checked`).
import { checked } from './check.js';
import { quantile } from './quantile.js';
import { proportionCI, meanCI } from './planning.js';

export { quantile } from './quantile.js';

const isNum = v => typeof v === 'number' && Number.isFinite(v);

function kahanSum(xs) {
  let sum = 0, c = 0;
  for (const x of xs) {
    const y = x - c;
    const t = sum + y;
    c = (t - sum) - y;
    sum = t;
  }
  return sum;
}

// Welford's one-pass algorithm.
function welfordSd(xs) {
  let n = 0, mean = 0, m2 = 0;
  for (const x of xs) {
    n++;
    const d = x - mean;
    mean += d / n;
    m2 += d * (x - mean);
  }
  return Math.sqrt(m2 / (n - 1));
}

function twoPassSd(xs, mean) {
  let ss = 0;
  for (const x of xs) ss += (x - mean) ** 2;
  return Math.sqrt(ss / (xs.length - 1));
}

// k-th smallest (0-based) by quickselect; works on a copy.
function select(arr, k) {
  const a = arr.slice();
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    const pivot = a[(lo + hi) >> 1];
    let i = lo, j = hi;
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) { [a[i], a[j]] = [a[j], a[i]]; i++; j--; }
    }
    if (k <= j) hi = j;
    else if (k >= i) lo = i;
    else return a[k];
  }
  return a[k];
}

function medianBySelect(xs) {
  const n = xs.length;
  return n % 2 ? select(xs, (n - 1) / 2) : (select(xs, n / 2 - 1) + select(xs, n / 2)) / 2;
}

/** Summary of the usable numbers in `values`; null/non-numeric entries count as missing. */
export function describe(values) {
  const xs = [];
  let missing = 0;
  for (const v of values) { if (isNum(v)) xs.push(v); else missing++; }
  const n = xs.length;
  if (n === 0) {
    return { n: 0, missing, mean: null, sd: null, min: null, q1: null, median: null, q3: null, max: null };
  }
  const sorted = xs.slice().sort((a, b) => a - b);
  const mean = checked(kahanSum(xs) / n, xs.reduce((s, x) => s + x, 0) / n,
    { tol: 1e-9, method: 'compensated (Kahan) sum', checkMethod: 'plain sum' });
  let sd = null;
  if (n > 1) {
    sd = checked(twoPassSd(xs, mean.value), welfordSd(xs),
      { tol: 1e-9, method: 'two-pass', checkMethod: 'Welford running' });
  }
  const median = checked(quantile(sorted, 0.5), medianBySelect(xs),
    { tol: 1e-9, method: 'sorted list', checkMethod: 'quickselect' });
  return {
    n, missing, mean, sd,
    min: sorted[0], q1: quantile(sorted, 0.25), median, q3: quantile(sorted, 0.75), max: sorted[n - 1],
  };
}

/**
 * Counts of each distinct non-null value, most frequent first (ties: first appearance).
 * Values are grouped by String(value), so 1 and "1" fall into the same row.
 * @returns {{rows: Array<{value:string,count:number,percent:number,ci:{low:object,high:object}}>, missing:number, percentCheck:object, countCheck:object}}
 */
export function frequencies(values, confidence = 0.95) {
  const counts = new Map();
  let missing = 0, total = 0;
  for (const v of values) {
    if (v === null || v === undefined) { missing++; continue; }
    const k = String(v);
    counts.set(k, (counts.get(k) || 0) + 1);
    total++;
  }
  const rows = [...counts.entries()] // Map keeps insertion order; sort is stable
    .sort((a, b) => b[1] - a[1])
    .map(([value, count]) => {
      const ci = proportionCI({ successes: count, n: total, confidence });
      return { value, count, percent: count / total * 100, ci: { low: ci.low, high: ci.high } };
    });
  const percentCheck = checked(kahanSum(rows.map(r => r.percent)), total > 0 ? 100 : 0,
    { tol: 1e-9, method: 'sum of percents', checkMethod: total > 0 ? 'expected 100' : 'expected 0 (no values)' });
  // Independent count: values.length - missing, vs the sum of the row counts.
  const countCheck = checked(rows.reduce((s, r) => s + r.count, 0), values.length - missing,
    { tol: 0, method: 'sum of row counts', checkMethod: 'values minus missing' });
  return { rows, missing, percentCheck, countCheck };
}

function sortedLabels(set) {
  const labels = [...set];
  const allNum = labels.every(l => l.trim() !== '' && Number.isFinite(Number(l)));
  return allNum ? labels.sort((a, b) => Number(a) - Number(b)) : labels.sort((a, b) => a.localeCompare(b));
}

/** Cross-tabulation of two columns; rows with a null in either column are excluded. */
export function crosstab(ds, rowCol, colCol) {
  const pairs = [];
  const rs = new Set(), cs = new Set();
  for (const r of ds.rows) {
    const a = r[rowCol], b = r[colCol];
    if (a === null || a === undefined || b === null || b === undefined) continue;
    pairs.push([String(a), String(b)]);
    rs.add(String(a)); cs.add(String(b));
  }
  const rows = sortedLabels(rs), cols = sortedLabels(cs);
  const ri = new Map(rows.map((l, i) => [l, i])), ci = new Map(cols.map((l, i) => [l, i]));
  const counts = rows.map(() => cols.map(() => 0));
  for (const [a, b] of pairs) counts[ri.get(a)][ci.get(b)]++;
  const byRows = counts.reduce((s, row) => s + row.reduce((x, y) => x + y, 0), 0);
  let byCols = 0;
  for (let j = 0; j < cols.length; j++) for (let i = 0; i < rows.length; i++) byCols += counts[i][j];
  const rowPercents = counts.map(row => {
    const t = row.reduce((x, y) => x + y, 0);
    return row.map(c => (t === 0 ? 0 : c / t * 100));
  });
  return { rows, cols, counts, rowPercents, totalCheck: byRows === byCols && byRows === pairs.length };
}

/** Mean, sd and CI of `valueCol` per `groupCol` group (null groups excluded, groups in natural-sort order). */
export function groupMeans(ds, groupCol, valueCol, confidence = 0.95) {
  const groups = new Map();
  for (const r of ds.rows) {
    const g = r[groupCol];
    if (g === null || g === undefined) continue;
    const k = String(g);
    if (!groups.has(k)) groups.set(k, []);
    if (isNum(r[valueCol])) groups.get(k).push(r[valueCol]);
  }
  const keys = sortedLabels(new Set(groups.keys()));
  return keys.map(group => {
    const d = describe(groups.get(group));
    const sd = d.n >= 2 ? d.sd : null;
    const ci = sd ? meanCI({ mean: d.mean.value, sd: sd.value, n: d.n, confidence }) : null;
    return { group, n: d.n, mean: d.mean, sd, ci };
  });
}
