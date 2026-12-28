/**
 * @typedef {{value:number, check:number, ok:boolean, method:string, checkMethod:string}} Checked
 */

/**
 * Pair a primary result with an independently computed check value.
 * `ok` is true when the two agree within `tol`, relative (or absolute when
 * the values are near zero): |a-b| <= tol * max(1, |a|, |b|).
 * Non-finite values only agree when they are identical (e.g. both Infinity).
 * @returns {Checked}
 */
export function checked(value, check, { tol = 1e-6, method = '', checkMethod = '' } = {}) {
  let ok;
  if (Number.isFinite(value) && Number.isFinite(check)) {
    ok = Math.abs(value - check) <= tol * Math.max(1, Math.abs(value), Math.abs(check));
  } else {
    ok = value === check;
  }
  return { value, check, ok, method, checkMethod };
}
