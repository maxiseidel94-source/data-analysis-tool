# Data Analysis Tool — Design

## Intent
A guided, offline tool that walks a non-specialist through a whole data job —
planning a study, collecting data, cleaning, processing, analysing, reporting —
mainly for surveys/questionnaires. Every number is double-checked and every
major step can be exported.

## Goals
- Six steps in a sidebar: **Plan → Collect → Clean → Process → Analyse → Report**.
- Plain-language questions, "i" explanations for every term, sensible defaults
  (95 % confidence, ±5 % margin, 50 % expected proportion).
- **Plan** calculators:
  - Sample size for a proportion (with finite-population correction).
  - Sample size for a mean (given expected standard deviation).
  - Margin of error from a sample size.
  - Confidence interval for a proportion (Wilson) and for a mean (t).
  - Group sizes: proportional and equal allocation of a sample across strata,
    with largest-remainder rounding so groups sum exactly to the total.
  - Adjustment for expected response rate.
  - Data-source helper: a few plain questions → recommended sampling approach
    (census, simple random, stratified, cluster, existing records, convenience
    with a warning) and why.
- **Collect**: load CSV or Excel, or paste/type data; detect column types.
- **Clean**: find exact duplicates, missing values, numeric outliers (IQR rule),
  inconsistent text (whitespace/case); one-click fixes; every change logged and
  undoable. **Privacy check**: flag columns that look like names, emails,
  phones, IDs; offer to drop or mask them; warn on small groups (< 5) that
  could identify people.
- **Process**: recode/rename columns, filter rows, derive simple columns.
- **Analyse**: per-column summaries (count, mean, median, SD, min/max,
  quartiles), frequency tables with percentages and CIs, group comparisons
  (means by group, crosstab), simple bar charts.
- **Report**: "Export this section" per step (printable HTML → PDF/Word) and a
  full report.
- **Double-checking**: each displayed result is computed by two independent
  methods (e.g. closed form vs. iterative/alternative formula, two-pass vs.
  Welford variance, inverse-normal vs. table/bisection). Agreement → green tick;
  disagreement → visible warning. Inputs are validated with plain messages.

## Non-goals
- No server, accounts, cloud storage or data upload — data stays on the machine.
- No advanced modelling (regression, weighting, multilevel) in this version.

## Anti-goals
- Silent wrong numbers. Anything unchecked or out of range must say so.
- Jargon without an explanation.

## Constraints
- Opens in a browser, works offline, no install for the user.

## Approaches
1. **Single-folder browser app, plain HTML/JS (chosen).** No install, offline,
   data stays local. Maths in a pure ES module tested in Node.
2. Python + Streamlit: strong stats libraries, but users must install Python
   and run a server — bad for non-specialists.
3. Spreadsheet template: familiar, but cleaning/undo/double-checking and
   guidance are hard to make robust.
User approved the design as proposed ("sounds good run with it"); approach 1
was my call.

## Decisions (mine, stated to the user)
- Plain HTML/CSS/JS, no build step. Maths in `src/stats.js` (pure functions,
  no DOM) so it is unit-testable in Node.
- Excel reading via SheetJS, vendored locally so it works offline; CSV via an
  in-house RFC 4180 parser (tested).
- Tests: Node's built-in test runner; reference values generated with SciPy
  and checked against published textbook values.
- "Confidenciality" was ambiguous and unanswered → both are included:
  confidence levels in the calculators, privacy check in Clean.
