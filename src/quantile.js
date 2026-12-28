// Quantile with linear interpolation (R type 7 / Excel QUARTILE.INC). Pure module.

/** @param {number[]} sorted ascending numbers  @param {number} q 0..1 */
export function quantile(sorted, q) {
  if (!Array.isArray(sorted) || sorted.length === 0) throw new RangeError('Cannot compute a quantile of an empty list.');
  if (typeof q !== 'number' || !(q >= 0 && q <= 1)) throw new RangeError('The quantile must be a number between 0 and 1.');
  const h = (sorted.length - 1) * q;
  const lo = Math.floor(h), hi = Math.ceil(h);
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}
