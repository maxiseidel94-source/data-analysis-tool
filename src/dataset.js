// Loading data: CSV/Excel -> Dataset. Pure module, no DOM.
// Dataset = { columns, rows: Array<Record<string,string|number|null>>, types: Record<string,'number'|'text'|'date'> }

const MISSING = new Set(['', 'n/a', 'na', '-', '.', 'null']);
const isMissing = s => MISSING.has(String(s ?? '').trim().toLowerCase());

/**
 * RFC 4180 parser; strips BOM; auto-detects , ; or tab from the first line (outside quotes).
 * A `"` opens a quoted field only at the very start of a field; elsewhere it is a literal character.
 * Returns { rows, warnings } with plain-language warnings about malformed input.
 */
export function parseCSVReport(text) {
  const warnings = [];
  if (text == null) return { rows: [], warnings };
  text = String(text);
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  if (text === '') return { rows: [], warnings };

  const counts = { ',': 0, ';': 0, '\t': 0 };
  let q = false, start = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') i++; else q = false; } continue; }
    if (c === '\n' || c === '\r') break;
    if (c === '"' && start) { q = true; start = false; continue; }
    if (c in counts) { counts[c]++; start = true; } else start = false;
  }
  let delim = ',';
  for (const d of [';', '\t']) if (counts[d] > counts[delim]) delim = d;

  const table = [];
  let row = [], field = '', inQ = false, any = false, atStart = true, quoteRow = 0;
  const endRow = () => {
    row.push(field); field = '';
    if (!(row.length === 1 && row[0] === '' && !any)) table.push(row); // skip fully blank lines
    row = []; any = false; atStart = true;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
      } else field += c;
    } else if (c === '"' && atStart) { inQ = true; any = true; atStart = false; quoteRow = table.length + 1; }
    else if (c === delim) { row.push(field); field = ''; any = true; atStart = true; }
    else if (c === '\r') { if (text[i + 1] === '\n') i++; endRow(); }
    else if (c === '\n') endRow();
    else { field += c; any = true; atStart = false; }
  }
  if (field !== '' || row.length || any) endRow();
  if (inQ) warnings.push(`A quotation mark that starts on row ${quoteRow} is never closed, so everything after it was read as one value. Check the file around row ${quoteRow}.`);
  if (table.length) {
    const w = table[0].length;
    table.forEach((r, i) => {
      if (i > 0 && r.length > w) warnings.push(`Row ${i + 1} has more values than there are column names; extra columns were added.`);
    });
  }
  return { rows: table, warnings };
}

export function parseCSV(text) { return parseCSVReport(text).rows; }

/**
 * Parse a number from text. Returns number, null (missing token) or NaN (not a number).
 * Without `convention` (stateless guess): when both '.' and ',' appear, the LAST one is the decimal separator;
 * a single ',' with no '.' is a DECIMAL comma (European convention): '1,234' -> 1.234.
 * With `convention` 'comma' (1.234,5) or 'dot' (1,234.5) — decided once per column by numberConvention —
 * the other separator is only accepted as a thousands separator in groups of three; anything else is NaN.
 */
export function toNumber(s, convention) {
  if (s == null) return null;
  if (typeof s === 'number') return s;
  let t = String(s).trim();
  if (isMissing(t)) return null;
  if (t.endsWith('%')) t = t.slice(0, -1).trim();
  const m = /^([+-]?)(\d[\d.,]*|[.,]\d+)$/.exec(t);
  if (!m) return NaN;
  const sign = m[1] === '-' ? -1 : 1;
  const body = m[2];
  let norm;
  if (convention === 'comma') {
    norm = /^(?:(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d*)?|,\d+)$/.test(body) ? body.replace(/\./g, '').replace(',', '.') : null;
  } else if (convention === 'dot') {
    norm = /^(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)$/.test(body) ? body.replace(/,/g, '') : null;
  } else {
    const dots = (body.match(/\./g) || []).length;
    const commas = (body.match(/,/g) || []).length;
    if (dots && commas) {
      const dec = body.lastIndexOf('.') > body.lastIndexOf(',') ? '.' : ',';
      const thou = dec === '.' ? ',' : '.';
      const decCount = dec === '.' ? dots : commas;
      if (decCount !== 1 || body.indexOf(dec) < body.lastIndexOf(thou)) return NaN;
      norm = body.split(thou).join('').replace(dec, '.');
    } else if (commas) {
      norm = commas === 1 ? body.replace(',', '.') : (/^\d{1,3}(,\d{3})+$/.test(body) ? body.replace(/,/g, '') : null);
    } else if (dots > 1) {
      norm = /^\d{1,3}(\.\d{3})+$/.test(body) ? body.replace(/\./g, '') : null;
    } else norm = body;
  }
  if (norm == null) return NaN;
  const v = Number(norm);
  return Number.isFinite(v) ? sign * v : NaN;
}

/**
 * Decide a column's decimal convention once, from evidence across all its text values.
 * Comma-decimal evidence: '12,5', '1.234,56', '1.234.567', '1234,567'. Dot-decimal evidence: the mirror images.
 * A single separator followed by exactly three digits after 1–3 leading digits ('1.234', '12,500') is ambiguous.
 * Returns { convention: 'comma'|'dot'|null, ambiguous, mixed }.
 */
export function numberConvention(values) {
  let comma = false, dot = false, ambiguous = false;
  for (const v of values) {
    if (typeof v !== 'string') continue;
    let t = v.trim();
    if (t.endsWith('%')) t = t.slice(0, -1).trim();
    const m = /^[+-]?(\d[\d.,]*|[.,]\d+)$/.exec(t);
    if (!m) continue;
    const b = m[1];
    const dots = (b.match(/\./g) || []).length, commas = (b.match(/,/g) || []).length;
    if (!dots && !commas) continue;
    if (dots && commas) { if (b.lastIndexOf(',') > b.lastIndexOf('.')) comma = true; else dot = true; continue; }
    if (commas > 1) { dot = true; continue; }
    if (dots > 1) { comma = true; continue; }
    const i = b.search(/[.,]/);
    const before = b.slice(0, i), after = b.length - i - 1;
    if (after === 3 && before.length >= 1 && before.length <= 3 && before[0] !== '0') ambiguous = true;
    else if (commas) comma = true; else dot = true;
  }
  if (comma && dot) return { convention: null, ambiguous, mixed: true };
  if (comma) return { convention: 'comma', ambiguous: false, mixed: false };
  if (dot) return { convention: 'dot', ambiguous: false, mixed: false };
  return { convention: null, ambiguous, mixed: false };
}

const DATE_RE = /^(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})$/;
const LEADING_ZERO = /^[+-]?0\d/;

/**
 * 'number' | 'date' | 'text' from raw values; missing tokens are ignored (not in the 90 % denominator).
 * A column with any text value like '01067' or '007' stays text, so postcodes and codes keep their leading zeros.
 */
export function detectType(values, convention) {
  const present = values.filter(v => !isMissing(v));
  if (!present.length) return 'text';
  const leadingZero = present.some(v => typeof v === 'string' && LEADING_ZERO.test(v.trim()));
  if (!leadingZero) {
    const nums = present.filter(v => !Number.isNaN(toNumber(v, convention))).length;
    if (nums / present.length >= 0.9) return 'number';
  }
  const dates = present.filter(v => DATE_RE.test(String(v).trim())).length;
  if (dates / present.length >= 0.9) return 'date';
  return 'text';
}

/**
 * First row = headers. Blank -> `Column N`; duplicates get ` (2)`, ` (3)`...
 * Cells may be strings (CSV) or already-typed numbers (Excel). Each column's decimal convention is decided once
 * (numberConvention); unclear columns get a plain-language warning. Returns { dataset, warnings }.
 */
export function fromRowsReport(table) {
  const warnings = [];
  if (!table || !table.length) return { dataset: { columns: [], rows: [], types: {} }, warnings };
  const used = new Set();
  const width = Math.max(...table.map(r => r.length));
  const headerRow = Array.from({ length: width }, (_, i) => table[0][i]);
  const columns = headerRow.map((h, i) => {
    const base = String(h ?? '').trim() || `Column ${i + 1}`;
    let name = base, k = 2;
    while (used.has(name)) name = `${base} (${k++})`;
    used.add(name);
    return name;
  });
  const body = table.slice(1);
  const types = {}, conventions = {};
  columns.forEach((c, i) => {
    const values = body.map(r => r[i] ?? '');
    const conv = numberConvention(values);
    conventions[c] = conv.convention ?? undefined;
    types[c] = detectType(values, conventions[c]);
    if (types[c] !== 'number') return;
    if (conv.mixed) warnings.push(`Column "${c}": some values use a decimal comma (1,5) and others a decimal point (1.5). Each value was read on its own – check a few values.`);
    else if (conv.ambiguous) warnings.push(`Column "${c}": is 1.234 one thousand two hundred thirty-four, or one point two three four? Check a few values.`);
  });
  const rows = body.map(r => {
    const o = {};
    columns.forEach((c, i) => {
      const raw = r[i] ?? '';
      if (typeof raw === 'number') o[c] = Number.isFinite(raw) ? (types[c] === 'text' || types[c] === 'date' ? String(raw) : raw) : null;
      else if (isMissing(raw)) o[c] = null;
      else if (types[c] === 'number') {
        const n = toNumber(raw, conventions[c]);
        o[c] = Number.isNaN(n) ? String(raw).trim() : n; // stray text in a numeric column is kept for the cleaning step
      } else o[c] = String(raw).trim();
    });
    return o;
  });
  return { dataset: { columns, rows, types }, warnings };
}

/** Same as fromRowsReport, returning only the Dataset. */
export function fromRows(table) { return fromRowsReport(table).dataset; }

const pad2 = n => String(n).padStart(2, '0');
/** A date cell as ISO text: 'YYYY-MM-DD', plus ' HH:MM[:SS]' when it carries a time of day. */
function isoDate(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return '';
  // SheetJS gives the cell's wall-clock time either as UTC or as local time; take whichever lands on midnight.
  const utc = d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0;
  const local = !utc && d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0;
  const [y, mo, da, H, M, S] = local
    ? [d.getFullYear(), d.getMonth() + 1, d.getDate(), 0, 0, 0]
    : [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()];
  const day = `${y}-${pad2(mo)}-${pad2(da)}`;
  if (!H && !M && !S) return day;
  return `${day} ${pad2(H)}:${pad2(M)}${S ? ':' + pad2(S) : ''}`;
}

/** One cell by its stored type: numbers stay real numbers (display formats such as 1,234 or 13% are ignored). */
function cellValue(cell) {
  if (!cell) return '';
  switch (cell.t) {
    case 'n': return typeof cell.v === 'number' ? cell.v : '';
    case 'd': return isoDate(cell.v instanceof Date ? cell.v : new Date(cell.v));
    case 'b': return cell.v ? 'TRUE' : 'FALSE';
    case 'e': return String(cell.w ?? '#ERROR');
    case 's': case 'str': return String(cell.v ?? '');
    default: return cell.v == null ? '' : String(cell.v);
  }
}

/** First sheet of a workbook as { dataset, warnings } (SheetJS passed in, so this module stays DOM/global free). */
export function fromWorkbookReport(XLSX, arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws || !ws['!ref']) return { dataset: { columns: [], rows: [], types: {} }, warnings: [] };
  const range = XLSX.utils.decode_range(ws['!ref']);
  const table = [];
  for (let r = range.s.r; r <= range.e.r; r++) {
    const row = [];
    for (let c = range.s.c; c <= range.e.c; c++) row.push(cellValue(ws[XLSX.utils.encode_cell({ r, c })]));
    if (row.some(v => v !== '')) table.push(row); // skip fully blank rows, like the CSV reader
  }
  return fromRowsReport(table);
}

export function fromWorkbook(XLSX, arrayBuffer) { return fromWorkbookReport(XLSX, arrayBuffer).dataset; }
