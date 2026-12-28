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
/** Only real numbers count as numbers; text such as "007" or "0x10" is shown exactly as given. */
function isNumeric(v) {
  return typeof v === 'number';
}

function valueText(v) {
  if (typeof v === 'number') return formatNumber(v);
  if (v === null || v === undefined) return '–';
  return String(v);
}

/** Row labels (answers, groups) are names, never reformatted: 7 and "007" must stay distinguishable. */
function labelText(v) {
  if (v === null || v === undefined) return '–';
  return String(v);
}

/** The one badge rule: Checked → ✓/⚠ (with method and check value); plain number → "not checked"; text (even "12.5") → nothing. */
export function badgeHTML(value, c, { compact = false } = {}) {
  if (isCheckedObj(c)) {
    const how = `${c.method || 'method 1'} vs ${c.checkMethod || 'method 2'}; check value ${formatNumber(c.check)}`;
    if (compact) {
      return c.ok
        ? `<span class="badge ok mini" tabindex="0" title="${escapeHTML(how)}" aria-label="checked: ${escapeHTML(how)}">✓</span>`
        : `<span class="badge bad mini" tabindex="0" title="${escapeHTML(how)}" aria-label="check disagrees: ${escapeHTML(how)}">⚠</span>`;
    }
    return c.ok
      ? `<span class="badge ok" title="${escapeHTML(how)}">✓ checked</span><span class="how">${escapeHTML(how)}</span>`
      : `<span class="badge bad" title="${escapeHTML(how)}">⚠ check disagrees</span><span class="how">${escapeHTML(how)}</span>`;
  }
  if (isNumeric(value)) return compact ? '' : '<span class="badge none">not checked</span>';
  return '';
}
const badge = badgeHTML;

function rowHTML([label, value, c]) {
  return `<tr><th>${escapeHTML(label)}</th><td>${escapeHTML(valueText(value))}</td><td>${badge(value, c)}</td></tr>`;
}

/** A table cell: Checked → value with a small ✓/⚠; anything else → plain text. */
function cellHTML(cell) {
  if (isCheckedObj(cell)) return `<td>${escapeHTML(formatNumber(cell.value))} ${badgeHTML(cell.value, cell, { compact: true })}</td>`;
  return `<td>${escapeHTML(valueText(cell))}</td>`;
}

const PLAIN_NOTE = 'Plain numbers in this table are counted or read directly from the data:';

function tableHTML(t) {
  const head = (t.head || []).map((h) => `<th scope="col">${escapeHTML(h)}</th>`).join('');
  const rows = (t.rows || []).map((r) => {
    const [first, ...rest] = r;
    return `<tr><th scope="row">${escapeHTML(labelText(first))}</th>${rest.map(cellHTML).join('')}</tr>`;
  }).join('');
  const plain = (t.rows || []).some((r) => r.slice(1).some((c) => !isCheckedObj(c) && isNumeric(c)));
  return `<div class="table-wrap"><table class="grid">` +
    (t.caption ? `<caption>${escapeHTML(t.caption)}</caption>` : '') +
    (head ? `<thead><tr>${head}</tr></thead>` : '') + `<tbody>${rows}</tbody></table></div>` +
    (plain ? `<p class="note">${PLAIN_NOTE} <span class="badge none">not checked</span></p>` : '');
}

/**
 * Horizontal bar chart as inline SVG. bars = [{label, percent}] (percent 0–100).
 * Text labels and percentages are drawn next to the bars; role="img" + aria-label describe it.
 */
export function barChartSVG(bars, { title = 'Bar chart' } = {}) {
  const list = (bars || []).slice(0, 30);
  const rowH = 30, labelW = 170, barW = 300, pad = 6, width = labelW + barW + 70;
  const height = list.length * rowH + pad * 2;
  const short = (s) => (s.length > 22 ? s.slice(0, 21) + '…' : s);
  const desc = `${title}: ` + list.map((b) => `${b.label} ${formatNumber(b.percent, { decimals: 1 })}%`).join(', ');
  const items = list.map((b, i) => {
    const y = pad + i * rowH;
    const w = Math.max(0, Math.min(100, Number(b.percent) || 0)) / 100 * barW;
    const label = String(b.label);
    return `<text x="${labelW - 8}" y="${y + 20}" text-anchor="end" font-size="15" fill="#222">${escapeHTML(short(label))}</text>` +
      `<rect x="${labelW}" y="${y + 4}" width="${w.toFixed(1)}" height="${rowH - 8}" fill="#2f6f9f"><title>${escapeHTML(label)}</title></rect>` +
      `<text x="${(labelW + w + 6).toFixed(1)}" y="${y + 20}" font-size="15" fill="#222">${escapeHTML(formatNumber(b.percent, { decimals: 1 }))}%</text>`;
  }).join('');
  return `<svg class="bar-chart" role="img" aria-label="${escapeHTML(desc)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${items}</svg>`;
}

function blockHTML(b) {
  const rows = (b.rows || []).map(rowHTML).join('');
  return `<div class="block"><h3>${escapeHTML(b.heading)}</h3>` +
    (b.chart ? barChartSVG(b.chart, { title: b.heading }) : '') +
    (b.table ? tableHTML(b.table) : '') +
    (rows ? `<table>${rows}</table>` : '') +
    (b.note ? `<p class="note">${escapeHTML(b.note)}</p>` : '') + '</div>';
}

/** Result blocks as an HTML fragment (used on screen, same badge rule as the reports). */
export function blocksHTML(blocks) {
  return (blocks || []).map(blockHTML).join('');
}

function sectionBody(title, blocks, date) {
  return `<section class="section"><h2>${escapeHTML(title)}</h2>` +
    `<p class="meta">${escapeHTML(date)} · ${TOOL}</p>` +
    (blocks || []).map(blockHTML).join('') + '</section>';
}

const CSS = `body{font-family:system-ui,Arial,sans-serif;max-width:800px;margin:2em auto;padding:0 1em;color:#222;line-height:1.4}
h1{font-size:1.6em}h2{border-bottom:2px solid #444;padding-bottom:.2em}h3{margin-bottom:.3em}
.meta,.note,.how{color:#555;font-size:.85em}.note{white-space:pre-wrap}.how{display:block}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.3em .5em;border-bottom:1px solid #ddd;vertical-align:top}
.badge{padding:.1em .5em;border-radius:.6em;font-size:.85em;white-space:nowrap}
.mini{padding:0 .35em}.grid th,.grid td{text-align:right}.grid th:first-child,.grid td:first-child{text-align:left}caption{text-align:left;font-weight:bold;padding:.3em 0}.bar-chart{max-width:100%;height:auto}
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
<p>Key numbers are calculated twice, by two different methods.</p>
<ul><li><b>✓ checked</b> – the two calculations agree. It does not check whether the data itself is right – check your data in the Clean step.</li>
<li><b>⚠ check disagrees</b> – the two calculations differ. Treat the number with caution and verify it.</li>
<li><b>not checked</b> – no second calculation was made for this number.</li></ul></div>`;

/** Whole report: array of {title, blocks}. */
export function fullReportHTML(sections, { date } = {}) {
  const d = date || today();
  const body = `<h1>${TOOL} – Report</h1><p class="meta">${escapeHTML(d)}</p>${INTRO}` +
    (sections || []).map((s) => sectionBody(s.title, s.blocks, d)).join('');
  return page(`${TOOL} – Report`, body);
}
