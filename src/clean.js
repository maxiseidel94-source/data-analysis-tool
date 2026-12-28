// Cleaning and privacy: duplicates, missing values, outliers, text tidy, privacy scan, undo.
// Pure module, no DOM. Every function returns a new Dataset and never mutates its input.
import { quantile } from './quantile.js';

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const cloneDs = ds => ({ columns: [...ds.columns], rows: ds.rows.map(r => ({ ...r })), types: { ...ds.types } });
const needCol = (ds, col) => {
  if (!ds.columns.includes(col)) throw new RangeError(`There is no column called "${col}".`);
};

/** Indices of rows identical to an earlier row (1 and "1" are different values). */
export function findDuplicates(ds) {
  const seen = new Set(), out = [];
  ds.rows.forEach((r, i) => {
    const key = JSON.stringify(ds.columns.map(c => { const v = r[c] ?? null; return [typeof v, v]; }));
    if (seen.has(key)) out.push(i); else seen.add(key);
  });
  return out;
}

export function removeRows(ds, indices) {
  const drop = new Set(indices);
  const out = cloneDs(ds);
  out.rows = out.rows.filter((_, i) => !drop.has(i));
  return out;
}

export function missingReport(ds) {
  const rep = {};
  for (const c of ds.columns) {
    const missing = ds.rows.filter(r => r[c] === null || r[c] === undefined).length;
    rep[c] = { missing, percent: ds.rows.length ? (missing / ds.rows.length) * 100 : 0 };
  }
  return rep;
}

/** For 'number' columns: non-null values that are not finite numbers (up to 3 examples each). */
export function nonNumericReport(ds) {
  const rep = {};
  for (const c of ds.columns) {
    if (ds.types[c] !== 'number') continue;
    const bad = ds.rows.map(r => r[c]).filter(v => v !== null && v !== undefined && !isNum(v));
    if (bad.length) rep[c] = { count: bad.length, examples: bad.slice(0, 3).map(String) };
  }
  return rep;
}

export function fillMissing(ds, col, strategy, value) {
  needCol(ds, col);
  const isNull = v => v === null || v === undefined;
  let fill;
  if (strategy === 'value') fill = value;
  else if (strategy === 'mean' || strategy === 'median') {
    const nums = ds.rows.map(r => r[col]).filter(isNum).sort((a, b) => a - b);
    if (!nums.length) throw new RangeError(`Column "${col}" has no numbers to calculate a ${strategy} from.`);
    fill = strategy === 'median' ? quantile(nums, 0.5) : nums.reduce((s, v) => s + v, 0) / nums.length;
  } else if (strategy === 'mode') {
    const counts = new Map();
    for (const r of ds.rows) if (!isNull(r[col])) counts.set(r[col], (counts.get(r[col]) ?? 0) + 1);
    if (!counts.size) throw new RangeError(`Column "${col}" has no values to find the most common one from.`);
    let best = 0;
    for (const [v, n] of counts) if (n > best) { best = n; fill = v; } // strict >: ties keep first occurring
  } else throw new RangeError(`Unknown way of filling gaps: "${strategy}".`);
  const out = cloneDs(ds);
  for (const r of out.rows) if (isNull(r[col])) r[col] = fill;
  return out;
}

/** Tukey fences (1.5 x IQR). Only finite numbers are considered. */
export function findOutliers(ds, col) {
  needCol(ds, col);
  const nums = ds.rows.map(r => r[col]).filter(isNum).sort((a, b) => a - b);
  if (!nums.length) return { indices: [], low: null, high: null };
  const q1 = quantile(nums, 0.25), q3 = quantile(nums, 0.75), iqr = q3 - q1;
  const low = q1 - 1.5 * iqr, high = q3 + 1.5 * iqr;
  const indices = [];
  ds.rows.forEach((r, i) => { const v = r[col]; if (isNum(v) && (v < low || v > high)) indices.push(i); });
  return { indices, low, high };
}

/** Trim, collapse spaces; spellings differing only by case become the most frequent one (ties: first seen). */
export function tidyText(ds, col) {
  needCol(ds, col);
  const clean = v => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v);
  const groups = new Map(); // lower -> Map(spelling -> count) in first-seen order
  for (const r of ds.rows) {
    const v = clean(r[col]);
    if (typeof v !== 'string') continue;
    const k = v.toLowerCase();
    if (!groups.has(k)) groups.set(k, new Map());
    const m = groups.get(k);
    m.set(v, (m.get(v) ?? 0) + 1);
  }
  const winner = new Map();
  for (const [k, m] of groups) {
    let best = 0, w;
    for (const [s, n] of m) if (n > best) { best = n; w = s; }
    winner.set(k, w);
  }
  const out = cloneDs(ds);
  for (const r of out.rows) {
    const v = clean(r[col]);
    r[col] = typeof v === 'string' ? winner.get(v.toLowerCase()) : v;
  }
  return out;
}

// Header rules, first match wins. `tokens`: whole words; `prefix`: a word starting with it; `suffix`: a word ending
// with it; `sub`: anywhere in the name. False positives (e.g. "Produktname") only warn; a miss leaks personal data.
const HEADER_RULES = [
  { kind: 'email', what: 'an email address', tokens: ['email', 'mail'], sub: ['email'] },
  { kind: 'phone', what: 'a phone number', tokens: ['tel', 'fax'], prefix: ['handy', 'mobil'], sub: ['telefon', 'phone'] },
  { kind: 'birthdate', what: 'a date of birth', tokens: ['dob'], sub: ['geburt', 'birth'] },
  { kind: 'name', what: 'a person\'s name', suffix: ['name'], sub: ['firstname', 'lastname', 'surname', 'familienname', 'vorname', 'nachname'] },
  { kind: 'postcode', what: 'an address', sub: ['strasse', 'anschrift', 'hausnummer', 'hausnr', 'wohnort', 'adresse', 'address', 'street'] },
  { kind: 'postcode', what: 'a place of residence or postcode', tokens: ['ort', 'stadt', 'city', 'plz', 'zip', 'postcode'], sub: ['postleitzahl', 'postal'] },
  { kind: 'id', what: 'an identifier', tokens: ['id', 'ausweis', 'iban'],
    sub: ['kundennummer', 'kundennr', 'matrikel', 'personalnummer', 'personalnr', 'sozialvers', 'kontonummer', 'iban', 'ausweis', 'passport', 'steuer'] },
];
/** Header → lower-case words: camelCase split, umlauts and ß spelled out (Straße → strasse, KundenID → kunden id). */
export function headerTokens(column) {
  return String(column)
    .replace(/([a-zäöü\d])([A-ZÄÖÜ])/g, '$1 $2')
    .replace(/([A-ZÄÖÜ]+)([A-ZÄÖÜ][a-zäöüß])/g, '$1 $2')
    .toLowerCase()
    .replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .split(/[^a-z0-9]+/).filter(Boolean);
}
function headerRule(column) {
  const tokens = headerTokens(column);
  const joined = tokens.join('');
  return HEADER_RULES.find(r =>
    tokens.some(t => (r.tokens || []).includes(t) || (r.prefix || []).some(p => t.startsWith(p)) || (r.suffix || []).some(x => t.endsWith(x))) ||
    (r.sub || []).some(x => joined.includes(x)));
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_LIKE = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})$/;
const isPhone = s => {
  const t = s.trim();
  if (!/^\+?[\d\s().\/-]+$/.test(t) || DATE_LIKE.test(t)) return false;
  const digits = t.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15;
};
const isIban = s => /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s.replace(/\s+/g, '').toUpperCase());

/** Flags columns that probably hold personal data, by header words and by value patterns. */
export function privacyScan(ds) {
  const findings = [];
  for (const column of ds.columns) {
    const rule = headerRule(column);
    let hit = rule ? { column, kind: rule.kind, reason: `The column name "${column}" suggests it contains ${rule.what}.` } : null;
    if (!hit) {
      // whole numbers are checked too, as text: a phone number saved as a number (4915112345678) is still a phone number
      const raw = ds.rows.map(r => r[column]);
      const vals = raw.filter(v => typeof v === 'string' && v.trim() !== '');
      const numPhones = raw.filter(v => Number.isInteger(v) && v > 0 && /^\d{9,15}$/.test(String(v))).length;
      const nonNull = ds.rows.filter(r => r[column] !== null && r[column] !== undefined).length;
      const share = pred => nonNull > 0 && vals.filter(pred).length / nonNull >= 0.5;
      if (share(v => EMAIL_RE.test(v.trim()))) hit = { column, kind: 'email', reason: `Most values in "${column}" look like email addresses.` };
      else if (share(isIban)) hit = { column, kind: 'id', reason: `Most values in "${column}" look like bank account numbers (IBAN).` };
      else if (nonNull > 0 && (vals.filter(isPhone).length + numPhones) / nonNull >= 0.5) hit = { column, kind: 'phone', reason: `Most values in "${column}" look like phone numbers.` };
    }
    if (hit) findings.push(hit);
  }
  return findings;
}

/** Replace each distinct value by "Person 1", "Person 2", ... (nulls stay null). */
export function maskColumn(ds, col) {
  needCol(ds, col);
  const ids = new Map();
  const out = cloneDs(ds);
  for (const r of out.rows) {
    const v = r[col];
    if (v === null || v === undefined) continue;
    if (!ids.has(v)) ids.set(v, `Person ${ids.size + 1}`);
    r[col] = ids.get(v);
  }
  out.types[col] = 'text';
  return out;
}

export function dropColumn(ds, col) {
  needCol(ds, col);
  const out = cloneDs(ds);
  out.columns = out.columns.filter(c => c !== col);
  delete out.types[col];
  for (const r of out.rows) delete r[col];
  return out;
}

/** Groups with fewer than `min` people could make individuals identifiable. */
export function smallGroupWarnings(ds, col, min = 5) {
  needCol(ds, col);
  const counts = new Map();
  for (const r of ds.rows) {
    const v = r[col];
    if (v !== null && v !== undefined) counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return [...counts].filter(([, n]) => n < min).map(([value, count]) => ({ value, count }));
}

/** Undo log. `Change = { label, before }`. */
export class History {
  #current; #changes = [];
  constructor(ds) { this.#current = ds; }
  apply(label, fn) {
    const next = fn(this.#current);
    this.#changes.push({ label, before: this.#current });
    this.#current = next;
    return next;
  }
  undo() {
    const last = this.#changes.pop();
    if (last) this.#current = last.before;
    return this.#current;
  }
  get current() { return this.#current; }
  get log() { return this.#changes.map(c => c.label); }
}
