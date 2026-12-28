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
 * Separators: when both '.' and ',' appear, the LAST one is the decimal separator.
 * A single ',' with no '.' is a DECIMAL comma (European convention): '1,234' -> 1.234.
 * (Stateless on purpose; the function never guesses from neighbouring values.)
 */
export function toNumber(s) {
  if (s == null) return null;
  if (typeof s === 'number') return s;
  let t = String(s).trim();
  if (isMissing(t)) return null;
  if (t.endsWith('%')) t = t.slice(0, -1).trim();
  const m = /^([+-]?)(\d[\d.,]*|[.,]\d+)$/.exec(t);
  if (!m) return NaN;
  const sign = m[1] === '-' ? -1 : 1;
  const body = m[2];
  const dots = (body.match(/\./g) || []).length;
  const commas = (body.match(/,/g) || []).length;
  let norm;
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
  if (norm == null) return NaN;
  const v = Number(norm);
  return Number.isFinite(v) ? sign * v : NaN;
}

const DATE_RE = /^(\d{4}-\d{2}-\d{2}|\d{2}\.\d{2}\.\d{4})$/;

/** 'number' | 'date' | 'text' from raw strings; missing tokens are ignored (not in the 90 % denominator). */
export function detectType(values) {
  const present = values.filter(v => !isMissing(v));
  if (!present.length) return 'text';
  const nums = present.filter(v => !Number.isNaN(toNumber(v))).length;
  if (nums / present.length >= 0.9) return 'number';
  const dates = present.filter(v => DATE_RE.test(String(v).trim())).length;
  if (dates / present.length >= 0.9) return 'date';
  return 'text';
}

/** First row = headers. Blank -> `Column N`; duplicates get ` (2)`, ` (3)`... */
export function fromRows(table) {
  if (!table || !table.length) return { columns: [], rows: [], types: {} };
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
  const types = {};
  columns.forEach((c, i) => { types[c] = detectType(body.map(r => r[i] ?? '')); });
  const rows = body.map(r => {
    const o = {};
    columns.forEach((c, i) => {
      const raw = r[i] ?? '';
      if (isMissing(raw)) o[c] = null;
      else if (types[c] === 'number') {
        const n = toNumber(raw);
        o[c] = Number.isNaN(n) ? String(raw).trim() : n; // stray text in a numeric column is kept for the cleaning step
      } else o[c] = String(raw).trim();
    });
    return o;
  });
  return { columns, rows, types };
}

/** First sheet of a workbook (SheetJS passed in, so this module stays DOM/global free). */
export function fromWorkbook(XLSX, arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) return { columns: [], rows: [], types: {} };
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
  return fromRows(aoa.map(r => r.map(v => String(v ?? ''))));
}
