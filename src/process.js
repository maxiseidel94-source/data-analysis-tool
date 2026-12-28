// Processing: rename, recode, filter, derive. Pure module, no DOM; never mutates its input.
import { detectType, toNumber } from './dataset.js';

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const need = (ds, col) => {
  if (!ds.columns.includes(col)) throw new RangeError(`There is no column called "${col}".`);
};

export function renameColumn(ds, from, to) {
  need(ds, from);
  const name = String(to ?? '').trim();
  if (!name) throw new RangeError(`Please give column "${from}" a name that is not empty.`);
  if (name !== from && ds.columns.includes(name)) throw new RangeError(`A column called "${name}" already exists. Pick a different name.`);
  const columns = ds.columns.map(c => (c === from ? name : c));
  const types = {};
  for (const c of ds.columns) types[c === from ? name : c] = ds.types[c];
  const rows = ds.rows.map(r => {
    const o = {};
    for (const c of ds.columns) o[c === from ? name : c] = r[c];
    return o;
  });
  return { columns, rows, types };
}

export function recode(ds, col, map) {
  need(ds, col);
  const vals = ds.rows.map(r => {
    const v = r[col];
    if (v === null || v === undefined) return null;
    const k = String(v);
    return Object.hasOwn(map, k) ? map[k] : v;
  });
  const type = detectType(vals.filter(v => v !== null).map(String));
  const out = vals.map(v => {
    if (v === null || type !== 'number') return v;
    const n = toNumber(v);
    return n === null || Number.isNaN(n) ? v : n; // stray text stays for the cleaning step
  });
  return {
    columns: [...ds.columns],
    rows: ds.rows.map((r, i) => ({ ...r, [col]: out[i] })),
    types: { ...ds.types, [col]: type },
  };
}

export function filterRows(ds, { col, op, value }) {
  need(ds, col);
  let keep;
  if (['>', '<', '>=', '<='].includes(op)) {
    const t = toNumber(value);
    if (t === null || !Number.isFinite(t)) throw new RangeError(`"${value}" is not a number, so column "${col}" cannot be compared with ${op}.`);
    const cmp = { '>': (a, b) => a > b, '<': (a, b) => a < b, '>=': (a, b) => a >= b, '<=': (a, b) => a <= b }[op];
    keep = v => isNum(v) && cmp(v, t);
  } else if (op === '=' || op === '!=') {
    const t = String(value ?? '').trim().toLowerCase();
    keep = v => (v === null || v === undefined ? op === '!=' : (String(v).trim().toLowerCase() === t) === (op === '='));
  } else if (op === 'contains') {
    const t = String(value ?? '').toLowerCase();
    keep = v => v !== null && v !== undefined && String(v).toLowerCase().includes(t);
  } else throw new RangeError(`"${op}" is not a filter this tool knows for column "${col}".`);
  return {
    columns: [...ds.columns],
    rows: ds.rows.filter(r => keep(r[col])).map(r => ({ ...r })),
    types: { ...ds.types },
  };
}

export function deriveColumn(ds, name, { op, a, b, bins } = {}) {
  if (ds.columns.includes(name)) throw new RangeError(`A column called "${name}" already exists. Pick a different name.`);
  if (!String(name ?? '').trim()) throw new RangeError('Please give the new column a name.');
  need(ds, a);
  let fn, type = 'number';
  if (op === 'bin') {
    if (!Array.isArray(bins) || bins.length < 1 || !bins.every(isNum) || bins.some((e, i) => i > 0 && e <= bins[i - 1]))
      throw new RangeError(`The group edges for "${a}" must be numbers in strictly ascending order, with at least one edge.`);
    type = 'text';
    const label = i => {
      if (i === bins.length - 1) return `${bins[i]}+`;
      const lo = bins[i], hi = bins[i + 1];
      return Number.isInteger(lo) && Number.isInteger(hi) ? `${lo}–${hi - 1}` : `${lo} to <${hi}`;
    };
    fn = r => {
      const v = r[a];
      if (!isNum(v) || v < bins[0]) return null;
      let i = bins.length - 1;
      while (v < bins[i]) i--;
      return label(i);
    };
  } else {
    const f = { '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => x / y }[op];
    if (!f) throw new RangeError(`"${op}" is not a calculation this tool knows. Use +, -, * or /.`);
    const constB = typeof b === 'number';
    if (!constB) need(ds, b);
    fn = r => {
      const x = r[a], y = constB ? b : r[b];
      if (!isNum(x) || !isNum(y) || (op === '/' && y === 0)) return null;
      const res = f(x, y);
      return Number.isFinite(res) ? res : null;
    };
  }
  return {
    columns: [...ds.columns, name],
    rows: ds.rows.map(r => ({ ...r, [name]: fn(r) })),
    types: { ...ds.types, [name]: type },
  };
}
