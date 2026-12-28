/** Report HTML builders (pure: return strings, no DOM). */

const TOOL = 'Data Analysis Tool';

export function escapeHTML(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Plain number formatting: ≤4 decimals by default, trailing zeros removed, no grouping. */
export function formatNumber(x, { decimals = 4 } = {}) {
  if (x === null || x === undefined) return '–';
  if (typeof x === 'number' && Number.isNaN(x)) return 'not available';
  if (!Number.isFinite(x)) return String(x);
  let s = x.toFixed(decimals);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s === '-0') s = '0';
  return s;
}

function today() { return new Date().toISOString().slice(0, 10); }

function isCheckedObj(c) {
  return c && typeof c === 'object' && 'ok' in c && 'check' in c;
}
function isNumeric(v) {
  if (typeof v === 'number') return true;
  return typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v));
}

function valueText(v) {
  if (typeof v === 'number') return formatNumber(v);
  if (v === null || v === undefined) return '–';
  if (isNumeric(v)) return formatNumber(Number(v));
  return String(v);
}

function badge(value, c) {
  if (isCheckedObj(c)) {
    const how = `${c.method || 'method 1'} vs ${c.checkMethod || 'method 2'}; check value ${formatNumber(c.check)}`;
    return c.ok
      ? `<span class="badge ok" title="${escapeHTML(how)}">✓ checked</span><span class="how">${escapeHTML(how)}</span>`
      : `<span class="badge bad" title="${escapeHTML(how)}">⚠ check disagrees</span><span class="how">${escapeHTML(how)}</span>`;
  }
  if (isNumeric(value)) return '<span class="badge none">not checked</span>';
  return '';
}

function rowHTML([label, value, c]) {
  return `<tr><th>${escapeHTML(label)}</th><td>${escapeHTML(valueText(value))}</td><td>${badge(value, c)}</td></tr>`;
}

function blockHTML(b) {
  const rows = (b.rows || []).map(rowHTML).join('');
  return `<div class="block"><h3>${escapeHTML(b.heading)}</h3>` +
    (rows ? `<table>${rows}</table>` : '') +
    (b.note ? `<p class="note">${escapeHTML(b.note)}</p>` : '') + '</div>';
}

function sectionBody(title, blocks, date) {
  return `<section class="section"><h2>${escapeHTML(title)}</h2>` +
    `<p class="meta">${escapeHTML(date)} · ${TOOL}</p>` +
    (blocks || []).map(blockHTML).join('') + '</section>';
}

const CSS = `body{font-family:system-ui,Arial,sans-serif;max-width:800px;margin:2em auto;padding:0 1em;color:#222;line-height:1.4}
h1{font-size:1.6em}h2{border-bottom:2px solid #444;padding-bottom:.2em}h3{margin-bottom:.3em}
.meta,.note,.how{color:#555;font-size:.85em}.how{display:block}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.3em .5em;border-bottom:1px solid #ddd;vertical-align:top}
.badge{padding:.1em .5em;border-radius:.6em;font-size:.85em;white-space:nowrap}
.ok{background:#dff3e0;color:#1b5e20}.bad{background:#fde0dc;color:#b71c1c}.none{background:#eee;color:#555}
@media print{.section{page-break-after:always;break-after:page}.section:last-child{page-break-after:auto;break-after:auto}body{margin:0}}`;

function page(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${escapeHTML(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
}

/** One step's report, as a standalone HTML document. */
export function sectionHTML(title, blocks, { date } = {}) {
  return page(title, sectionBody(title, blocks, date || today()));
}

const INTRO = `<div class="intro"><h2>How to read this report</h2>
<p>Every number in this tool is calculated twice, in two different ways.</p>
<ul><li><b>✓ checked</b> – both calculations gave the same answer, so the number can be trusted.</li>
<li><b>⚠ check disagrees</b> – the two calculations differ. Treat the number with caution and verify it.</li>
<li><b>not checked</b> – no second calculation was made for this number.</li></ul></div>`;

/** Whole report: array of {title, blocks}. */
export function fullReportHTML(sections, { date } = {}) {
  const d = date || today();
  const body = `<h1>${TOOL} – Report</h1><p class="meta">${escapeHTML(d)}</p>${INTRO}` +
    (sections || []).map((s) => sectionBody(s.title, s.blocks, d)).join('');
  return page(`${TOOL} – Report`, body);
}
