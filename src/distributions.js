// Normal and Student-t distributions. Pure functions, no DOM access.
// Each quantile has a primary method and an independent check method
// (numerical integration of the pdf + bisection) used by zFor / tFor.
import { checked } from './check.js';

const SQRT2 = Math.SQRT2;
const SQRTPI = Math.sqrt(Math.PI);

// ---------- error function ----------
// Series for small |x|, continued fraction for the tail. Both reach ~1e-15.
function erfSmall(x) { // |x| <= 2.5, all-positive-term series
  const x2 = x * x;
  let term = x, sum = x;
  for (let n = 1; n < 200; n++) {
    term *= 2 * x2 / (2 * n + 1);
    sum += term;
    if (term < 1e-17 * sum) break;
  }
  return 2 / SQRTPI * Math.exp(-x2) * sum;
}
function erfcLarge(x) { // x > 2.5, Laplace continued fraction (evaluated backwards)
  let f = x;
  for (let k = 120; k >= 1; k--) f = x + (k / 2) / f;
  return Math.exp(-x * x) / SQRTPI / f;
}
function erfc(x) {
  if (x < 0) return 2 - erfc(-x);
  return x <= 2.5 ? 1 - erfSmall(x) : erfcLarge(x);
}

/** Standard normal CDF. */
export function normalCdf(x) {
  if (Number.isNaN(x)) return NaN;
  return 0.5 * erfc(-x / SQRT2);
}
const normalPdf = (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

function checkProb(p) {
  if (!(p >= 0 && p <= 1)) throw new RangeError('Probability must be between 0 and 1.');
}

// ---------- normal quantile: Acklam + one Halley step ----------
const A = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
  1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
const B = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
  6.680131188771972e+01, -1.328068155288572e+01];
const C = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
  -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
const D = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
  3.754408661907416e+00];

/** Standard normal quantile (inverse CDF). */
export function normalQuantile(p) {
  checkProb(p);
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  const pl = 0.02425;
  let x;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) /
        ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
  } else if (p <= 1 - pl) {
    const q = p - 0.5, r = q * q;
    x = (((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q /
        (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) /
         ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
  }
  // Halley refinement (error measured in the smaller tail for accuracy)
  const err = p <= 0.5 ? normalCdf(x) - p : (1 - p) - normalCdf(-x); // = Phi(x) - p
  const u = err * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2);
  return x - u / (1 + x * u / 2);
}

// ---------- gamma / incomplete beta ----------
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(z) {
  if (z < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgamma(1 - z);
  z -= 1;
  let a = LANCZOS[0];
  const t = z + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}
function betacf(a, b, x) { // modified Lentz
  const TINY = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 1000; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
/** Regularized incomplete beta I_x(a,b). */
function betaInc(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2)
    ? bt * betacf(a, b, x) / a
    : 1 - bt * betacf(b, a, 1 - x) / b;
}

function checkDf(df) {
  if (!(df > 0)) throw new RangeError('Degrees of freedom must be greater than 0.');
}

/** Upper-tail probability P(T > t) for t >= 0. */
function tUpper(t, df) {
  return 0.5 * betaInc(df / (df + t * t), df / 2, 0.5);
}

/** Student-t CDF. */
export function tCdf(x, df) {
  checkDf(df);
  if (Number.isNaN(x)) return NaN;
  const up = tUpper(Math.abs(x), df);
  return x > 0 ? 1 - up : up;
}
const tPdf = (x, df) =>
  Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) -
    ((df + 1) / 2) * Math.log1p(x * x / df));

/** Student-t quantile: bisection on the upper tail, then Newton polish. */
export function tQuantile(p, df) {
  checkProb(p);
  checkDf(df);
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  const q = p < 0.5 ? p : 1 - p; // target upper tail, q < 0.5
  let lo = 0, hi = 1;
  while (tUpper(hi, df) > q) { lo = hi; hi *= 2; if (hi > 1e300) break; }
  for (let i = 0; i < 200 && hi - lo > 1e-15 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (tUpper(mid, df) > q) lo = mid; else hi = mid;
  }
  let t = (lo + hi) / 2;
  for (let i = 0; i < 3; i++) { // Newton on tail: f = tUpper - q, f' = -pdf
    const step = (tUpper(t, df) - q) / tPdf(t, df);
    if (!Number.isFinite(step)) break;
    const next = t + step;
    if (!(next > 0)) break;
    t = next;
  }
  return p < 0.5 ? -t : t;
}

// ---------- independent check methods ----------
// Composite Simpson rule on [0, x] of f.
function simpson(f, a, b, n = 2000) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return s * h / 3;
}
/** Integral of pdf on [0, x]. For the t pdf we substitute x = sinh(u) so heavy tails (df 1-2) stay smooth. */
function bisectOnIntegral(integral0to, p, grow) {
  // CDF(x) = 0.5 + integral0to(x) for x >= 0; use symmetry for p < 0.5.
  const target = Math.abs(p - 0.5);
  let lo = 0, hi = 1;
  while (integral0to(hi) < target) { lo = hi; hi *= 2; if (hi > grow) break; }
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (integral0to(mid) < target) lo = mid; else hi = mid;
  }
  const x = (lo + hi) / 2;
  return p < 0.5 ? -x : x;
}

/** Check method: bisection on Simpson integration of the normal pdf. */
export function normalQuantileCheck(p) {
  checkProb(p);
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  return bisectOnIntegral((x) => simpson(normalPdf, 0, x, 400), p, 40);
}

/** Check method: bisection on Simpson integration of the t pdf (sinh substitution). */
export function tQuantileCheck(p, df) {
  checkProb(p);
  checkDf(df);
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  const integral = (x) => simpson((u) => tPdf(Math.sinh(u), df) * Math.cosh(u), 0, Math.asinh(x), 1000);
  return bisectOnIntegral(integral, p, 1e12);
}

// ---------- checked critical values ----------
function checkConfidence(c) {
  if (!(c > 0 && c < 1)) throw new RangeError('Confidence must be between 0 and 1 (exclusive), e.g. 0.95.');
}

/** Two-sided critical z for the given confidence level (e.g. 0.95 -> 1.959964). */
export function zFor(confidence) {
  checkConfidence(confidence);
  const p = 1 - (1 - confidence) / 2;
  return checked(normalQuantile(p), normalQuantileCheck(p), {
    tol: 1e-6,
    method: 'Acklam approximation + Halley refinement',
    checkMethod: 'Bisection on numerical integration of the normal curve',
  });
}

/** Two-sided critical t for the given confidence level and degrees of freedom. */
export function tFor(confidence, df) {
  checkConfidence(confidence);
  checkDf(df);
  const p = 1 - (1 - confidence) / 2;
  return checked(tQuantile(p, df), tQuantileCheck(p, df), {
    tol: 1e-6,
    method: 'Incomplete beta function + bisection/Newton',
    checkMethod: 'Bisection on numerical integration of the t curve',
  });
}
