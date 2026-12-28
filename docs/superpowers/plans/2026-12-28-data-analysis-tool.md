# Data Analysis Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An offline, guided browser app (Plan → Collect → Clean → Process → Analyse → Report) for non-specialists, with double-checked statistics and per-step export.

**Architecture:** Static folder opened via `index.html`. All logic lives in pure ES modules under `src/` with no DOM access, unit-tested in Node. `src/app.js` is the only DOM layer: it renders steps and calls the pure modules. Every statistic is returned as a `Checked` value computed two independent ways.

**Tech Stack:** HTML/CSS/vanilla JS (ES modules, no build step); SheetJS (`vendor/xlsx.full.min.js`, vendored) for Excel; Node 22 built-in test runner; Python 3 + SciPy only to generate test reference values.

**Spec:** `docs/superpowers/specs/2026-12-28-data-analysis-tool-design.md`

## Global Constraints

- Works offline from the local folder; no network calls at runtime; data never leaves the machine.
- Defaults: confidence 95 %, margin ±5 %, expected proportion 50 %.
- Every number shown carries a check status: ✓ agrees / ⚠ disagrees / "not checked" never silently omitted.
- Plain-language labels; every statistical term has an "i" explanation.
- Pure modules (`src/*.js` except `app.js`) must not touch `document`/`window`.
- Because ES modules are blocked on `file://` in some browsers, the app ships a `start.sh`/`start.bat` that serves the folder with `python3 -m http.server` and opens the browser; `index.html` also shows a notice if modules fail to load.

## Review Focus

1. Semicolon-delimited CSV with decimal commas (`"1,5"`), as exported by German/European Excel → must parse as numbers 1.5 (Task 4 test `parses European CSV`).
2. UTF-8 BOM and umlauts in headers (`\uFEFFAlter;Größe`) → header is `Alter`, `Größe` intact (Task 4 test `strips BOM`).
3. Population smaller than the computed sample (N = 50, 95 %/5 %) → result ≤ N, never more people than exist (Task 2 test `fpc never exceeds population`).
4. Proportion CI with 0 or all successes (x = 0, n = 20; x = 20, n = 20) → Wilson interval stays inside [0,1], no NaN (Task 2 test `wilson edge cases`).
5. Text like `n/a`, `-`, empty string inside a numeric column → counted as missing, not as 0 and not breaking the mean (Task 4 `detectType` and Task 7 `describe ignores missing`).

---

## File Structure

| File | Responsibility |
|---|---|
| `src/check.js` | `checked(primary, secondary, tol)` → `Checked` object |
| `src/distributions.js` | normal & Student-t CDF/quantile, two methods each |
| `src/planning.js` | sample size, margin of error, CIs, allocation, response rate |
| `src/advisor.js` | data-source / sampling recommendation |
| `src/dataset.js` | CSV parse, type detection, `Dataset` shape, Excel adapter |
| `src/clean.js` | duplicates, missing, outliers, text tidy, privacy scan, undo log |
| `src/process.js` | rename, recode, filter, derive |
| `src/analyze.js` | descriptives, frequencies, crosstab, group means |
| `src/report.js` | section/full report HTML |
| `src/help.js` | glossary of plain-language explanations |
| `src/app.js`, `index.html`, `styles.css` | UI |
| `scripts/make_reference.py` | writes `tests/fixtures/reference.json` from SciPy |
| `tests/*.test.js` | Node tests, one per module |

Shared types (JSDoc):
- `Checked = { value: number, check: number, ok: boolean, method: string, checkMethod: string }`
- `Dataset = { columns: string[], rows: Array<Record<string, string|number|null>>, types: Record<string,'number'|'text'|'date'> }`
- `Change = { label: string, before: Dataset }` (undo log entry)

---

### Task 1: Distributions and the check helper

**Files:** Create `package.json` (`"type":"module"`, `"test":"node --test tests/"`), `src/check.js`, `src/distributions.js`, `scripts/make_reference.py`, `tests/fixtures/reference.json`, `tests/distributions.test.js`, `.gitignore`.

**Interfaces — Produces:**
- `checked(value:number, check:number, {tol=1e-6, method, checkMethod}) → Checked` (`ok` = relative or absolute diff ≤ tol)
- `normalCdf(x) → number`, `normalQuantile(p) → number`
- `tCdf(x, df) → number`, `tQuantile(p, df) → number`
- `zFor(confidence) → Checked` (two-sided, e.g. 0.95 → 1.959964)
- `tFor(confidence, df) → Checked`

- [ ] **Step 1:** Write `scripts/make_reference.py` producing JSON: `norm.ppf` for p in {0.8,0.9,0.95,0.975,0.995,0.9995}, `norm.cdf` for x in {-3,-1.96,0,1,2.5}, `t.ppf(0.975, df)` for df in {1,2,5,10,30,100}, `t.cdf` for (x,df) in {(2.228,10),(-1,5)}. Run it; commit output.
- [ ] **Step 2: Failing tests** — each reference value matched to 1e-7 relative; `zFor(0.95).value ≈ 1.959964` and `.ok === true`; `tFor(0.95, 10).value ≈ 2.228139`; `normalQuantile(0)` → `-Infinity`; `zFor(1)` and `zFor(0)` throw `RangeError` with message containing "between".
- [ ] **Step 3: Run** `npm test` → FAIL (module not found).
- [ ] **Step 4: Implement.** Primary methods: `normalCdf` via erfc (W. J. Cody rational approximation); `normalQuantile` via Acklam's algorithm + one Halley refinement step; `tCdf` via regularized incomplete beta (Lentz continued fraction); `tQuantile` via bisection then Newton on `tCdf`. Check methods (independent): normal quantile by bisection on Simpson integration of the pdf; t quantile by bisection on Simpson integration of the t pdf (transform for heavy tails at df < 3: integrate on [0, x] and use symmetry).
- [ ] **Step 5: Run** `npm test` → PASS.
- [ ] **Step 6: Commit** "Add distributions with independent checks".

### Task 2: Planning calculators

**Files:** Create `src/planning.js`, `tests/planning.test.js`.

**Interfaces — Consumes:** `zFor`, `tFor`, `checked`. **Produces:**
- `sampleSizeProportion({confidence=0.95, margin=0.05, p=0.5, population=null}) → {n:number, n0:number, z:Checked, check:Checked}`
- `sampleSizeMean({confidence, margin, sd, population=null}) → same shape`
- `marginOfError({confidence, n, p=0.5, population=null}) → Checked`
- `proportionCI({successes, n, confidence}) → {low:Checked, high:Checked, estimate:number}` (Wilson)
- `meanCI({mean, sd, n, confidence}) → {low:Checked, high:Checked}` (t)
- `allocate({total, groups:[{name, size}], method:'proportional'|'equal'}) → {allocations:[{name, n, exact}], check:{sumOk:boolean, withinOne:boolean}}`
- `adjustForResponse(n, responseRate) → number` (ceil(n / rate))

- [ ] **Step 1: Failing tests:**
  - `sampleSizeProportion({}).n === 385`; with `population: 1000` → `278`; with `population: 10000` → `370`; 99 %/±3 % → `1844`.
  - `fpc never exceeds population`: `population: 50` → `n <= 50` (expect 45).
  - `sampleSizeMean({margin: 2, sd: 10})` → `97`.
  - `marginOfError({n: 385}).value` ≈ 0.04995 (to 1e-4); with `population: 1000, n: 278` ≤ 0.05.
  - `proportionCI({successes: 45, n: 100})` → low ≈ 0.3561, high ≈ 0.5476 (4 dp).
  - `wilson edge cases`: x=0,n=20 → low = 0, high ≈ 0.1611; x=20,n=20 → high = 1, low ≈ 0.8389; no NaN.
  - `meanCI({mean: 50, sd: 10, n: 25})` → [45.872, 54.128] (3 dp).
  - `allocate({total: 100, groups:[{name:'A',size:500},{name:'B',size:300},{name:'C',size:200}]})` → 50/30/20; total 10 over sizes 1,1,1 → sums to 10, each 3 or 4.
  - `adjustForResponse(385, 0.4) === 963`.
  - Invalid inputs (margin 0, p 1.5, n 0, responseRate 0, population < 1) throw `RangeError` with a plain-language message.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Formulas: `n0 = z²p(1−p)/e²`, mean `n0 = (zσ/e)²`, FPC `n = n0 / (1 + (n0 − 1)/N)`, round up (round to 1e-9 first to avoid 384.0000000001 → 385 artefacts). Check for sample size: independent search — smallest integer n whose `marginOfError` (with FPC `sqrt((N−n)/(N−1))`) ≤ e; `check.ok` when equal to n. Wilson check: bounds found by bisection solving `(p̂−p)² = z²p(1−p)/n`. t-CI check: recompute with `tFor` check value. Allocation: Hamilton/largest-remainder.
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** "Add planning calculators".

### Task 3: Data-source advisor

**Files:** Create `src/advisor.js`, `tests/advisor.test.js`.

**Produces:** `QUESTIONS: Array<{id, text, options:[{value,label}]}>` and `recommend(answers) → {method:string, title:string, why:string, warnings:string[]}`.

Questions (ids): `hasList` (Do you have a list of everyone in the group? yes/no), `size` (small <200 / large), `subgroups` (Do you need to compare groups? yes/no), `spread` (Are people spread across many places? yes/no), `existingData` (Does the data already exist somewhere? yes/no).

Rules in order: existingData=yes → `existing-records`; size=small & hasList=yes → `census`; hasList=yes & subgroups=yes → `stratified`; hasList=yes → `simple-random`; spread=yes → `cluster`; else → `convenience` with warning "Results may not represent the whole group".

- [ ] **Step 1:** Tests for each rule path (6 tests) + missing answer → `RangeError`. **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS. **Step 5:** Commit.

### Task 4: Loading data

**Files:** Create `src/dataset.js`, `tests/dataset.test.js`, `vendor/xlsx.full.min.js` (download from `https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js`, record SHA-256 in `vendor/README.md`).

**Produces:**
- `parseCSV(text) → string[][]` (RFC 4180: quotes, escaped quotes, newlines in quotes, CRLF; strips BOM; auto-detects `,` `;` or tab by counting in the first line outside quotes)
- `toNumber(s) → number|null` (accepts `1.5`, `1,5`, `1.234,5`, `1,234.5`, `-3`, `45%`→45; missing tokens `'' n/a na - . NA N/A null` → null; anything else → NaN)
- `detectType(values:string[]) → 'number'|'text'|'date'` (number if ≥ 90 % of non-missing parse; date if ≥ 90 % match ISO `YYYY-MM-DD` or `DD.MM.YYYY`)
- `fromRows(table:string[][]) → Dataset` (first row = headers; blank headers → `Column N`; duplicate headers suffixed ` (2)`; numbers converted, missing → null)
- `fromWorkbook(XLSX, arrayBuffer) → Dataset` (first sheet, via `XLSX.utils.sheet_to_json(ws,{header:1, raw:false})` then `fromRows`)

- [ ] **Step 1: Failing tests:** quoted comma and embedded newline; `parses European CSV` (`"a;b\n1,5;2\n"` → number 1.5); `strips BOM`; `detectType(['1','2','n/a'])==='number'`; empty text → `Dataset` with 0 columns and no throw; header-only → 0 rows; duplicate headers; `fromWorkbook` with a workbook built by `XLSX.utils.aoa_to_sheet` (import SheetJS in test via `createRequire`).
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS. **Step 5:** Commit.

### Task 5: Cleaning and privacy

**Files:** Create `src/clean.js`, `tests/clean.test.js`.

**Produces** (all pure, return a new `Dataset`; never mutate input):
- `findDuplicates(ds) → number[]` (indices of rows identical to an earlier row)
- `removeRows(ds, indices) → Dataset`
- `missingReport(ds) → Record<col, {missing:number, percent:number}>`
- `fillMissing(ds, col, strategy:'mean'|'median'|'mode'|'value', value?) → Dataset`
- `findOutliers(ds, col) → {indices:number[], low:number, high:number}` (Tukey 1.5×IQR, quartiles as in Task 7)
- `tidyText(ds, col) → Dataset` (trim, collapse spaces; values differing only by case unified to the most frequent spelling)
- `privacyScan(ds) → Array<{column, kind:'email'|'phone'|'name'|'id'|'postcode', reason}>` (by header keywords EN+DE: name, vorname, nachname, email, e-mail, phone, telefon, tel, id, ausweis, iban, address, adresse, plz, zip; and by value patterns: email regex, ≥ 7-digit phone pattern, IBAN)
- `maskColumn(ds, col) → Dataset` (replace with `Person 1…n`, stable per distinct value), `dropColumn(ds, col)`
- `smallGroupWarnings(ds, col, min=5) → Array<{value, count}>`
- `History`: `class History { constructor(ds); apply(label, fn) ; undo() ; get current ; get log }`

- [ ] **Step 1: Failing tests:** duplicates; fill mean ignores nulls; outliers on `[1,2,3,4,100]` → index 4, fence high = 7 (Q1=2, Q3=4); tidyText `[' Yes','yes','YES ','no']` → all `yes`… unified to most frequent original spelling; privacyScan flags `E-Mail` header and an email-valued column with an innocent header; mask stable; small groups; undo restores previous dataset and input object is unchanged.
- [ ] **Step 2–5:** FAIL → implement → PASS → Commit.

### Task 6: Processing

**Files:** Create `src/process.js`, `tests/process.test.js`.

**Produces:** `renameColumn(ds, from, to)`, `recode(ds, col, map:Record<string,string>)`, `filterRows(ds, {col, op:'='|'!='|'>'|'<'|'>='|'<='|'contains', value})`, `deriveColumn(ds, name, {op:'+'|'-'|'*'|'/'|'bin', a, b?, bins?:number[]})` (null if any operand null or divide by 0; `bin` labels like `18–29`).

- [ ] **Steps 1–5:** tests for each op incl. renaming to an existing name → `RangeError`, divide by zero → null; then implement, PASS, Commit.

### Task 7: Analysis

**Files:** Create `src/analyze.js`, `tests/analyze.test.js`.

**Produces:**
- `quantile(sorted, q)` (linear interpolation, R type 7 / Excel QUARTILE.INC)
- `describe(values) → {n, missing, mean:Checked, sd:Checked, min, q1, median:Checked, q3, max}` — mean: Kahan sum vs naive sum; sd: two-pass vs Welford; median: sort vs quickselect.
- `frequencies(values, confidence=0.95) → Array<{value, count, percent, ci:{low,high}}>` (Wilson CI from Task 2; percents sum check)
- `crosstab(ds, rowCol, colCol) → {rows, cols, counts:number[][], rowPercents:number[][], totalCheck:boolean}` (grand total computed by row sums and by column sums)
- `groupMeans(ds, groupCol, valueCol, confidence) → Array<{group, n, mean, sd, ci}>`

- [ ] **Step 1: Failing tests:** `describe([2,4,4,4,5,5,7,9])` → mean 5, sd ≈ 2.138090, median 4.5, q1 4, q3 5.5; `describe ignores missing` (`[1, null, 3]` → n 2, missing 1, mean 2); large-offset values `[1e9+4, 1e9+7, 1e9+13, 1e9+16]` sd ≈ 5.477226 with `ok`; frequencies percents sum to 100; crosstab totals; groupMeans CI matches `meanCI`; single value → sd null, no throw.
- [ ] **Steps 2–5:** FAIL → implement → PASS → Commit.

### Task 8: Reports and glossary

**Files:** Create `src/report.js`, `src/help.js`, `tests/report.test.js`.

**Produces:**
- `GLOSSARY: Record<term, string>` — at least: confidence level, margin of error, sample size, population, finite population correction, confidence interval, standard deviation, median, quartile, outlier, stratified sample, response rate, check status.
- `sectionHTML(title, blocks:Array<{heading, rows:Array<[label, value, Checked?]>, note?}>) → string` (escapes HTML; shows ✓/⚠ per checked row; date; tool name)
- `fullReportHTML(sections) → string` (printable standalone HTML with print CSS)
- `escapeHTML(s)`

- [ ] **Steps 1–5:** tests: `<script>` in a value is escaped; ⚠ appears when `ok:false`; full report contains every section title; then implement, PASS, Commit.

### Task 9: User interface

**Files:** Create `index.html`, `styles.css`, `src/app.js`, `start.sh`, `start.bat`.

Layout: sidebar with the six steps and a status dot per step; main panel; "i" buttons open a glossary popover; each step has "Export this section" (opens printable HTML in a new window, and download `.html`); Report step offers full report. State: one `History` instance plus `planResults` and `analysisResults` objects in `app.js`. Each result row shows the value, a ✓ or ⚠ badge, and on hover the check method and value. Input errors (`RangeError`) shown inline next to the field in plain text.

- Plan: tabs for Sample size (proportion/mean), Margin of error, Confidence interval, Group sizes, Response rate, Where to get data (advisor).
- Collect: file picker (CSV/XLSX), paste box, preview table (first 50 rows) with detected types editable.
- Clean: cards for Duplicates, Missing values, Outliers, Tidy text, Privacy — each with a "Fix" button; change log with Undo.
- Process: rename/recode/filter/derive forms.
- Analyse: pick column → describe or frequencies with bar chart (inline SVG); pick two columns → crosstab or group means.

- [ ] **Step 1:** Build UI. **Step 2: Verify** with a headless browser (Chromium via Playwright if available, else `node --test` smoke importing modules) loading `tests/fixtures/sample-survey.csv` (create: 60 rows, semicolon, decimal comma, a duplicate row, missing values, an email column, one outlier) through every step without console errors. **Step 3:** Commit.

### Task 10: End-to-end check and README

**Files:** Create `README.md` (how to start, the six steps, what ✓/⚠ mean, how double-checking works, limitations).

- [ ] **Step 1:** Run `npm test` → all PASS. **Step 2:** Recompute Task 2 headline values with SciPy (`scripts/make_reference.py --planning`) and compare. **Step 3:** Commit.
