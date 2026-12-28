# SDD ledger — plan: docs/superpowers/plans/2026-12-28-data-analysis-tool.md
Spec: docs/superpowers/specs/2026-12-28-data-analysis-tool-design.md
Branch: data-analysis-tool (base a00a319)

## Pre-flight scan
| Tasks | Shared file/interface | Finding |
|---|---|---|
| T1→T2 | zFor/tFor/checked | consistent |
| T2→T7 | proportionCI (Wilson), meanCI | consistent |
| T5→T7 | quartiles for outliers "as in Task 7" | ORDER CONFLICT: T5 needs quantile before T7 exists |
| T4→T9 | Dataset, fromWorkbook, vendored SheetJS | test uses createRequire on .js in "type":"module" pkg → would load as ESM |
| T5→T9 | History | consistent |
| T8→T9 | sectionHTML/fullReportHTML/GLOSSARY | consistent |
| T1→T10 | make_reference.py --planning | T1 doesn't define flag |
| T1 | self-consistent | ok |
| T2 | self-consistent | ok (values verified vs SciPy) |
| T3 | self-consistent | ok |
| T4 | self-consistent | see SheetJS ruling |
| T5 | tidyText test ambiguous on ties | ruling below |
| T6 | bin label format loosely specified | ruling below |
| T7,T8 | self-consistent | ok |
| T9 | headless browser availability unknown | implementer checks; fallback allowed by plan |
| T10 | see T1 flag | ruling below |

Ruling: T5 creates `src/quantile.js` exporting `quantile(sorted, q)` (R type 7); T7 imports it and re-exports from analyze.js — dependency order — cost if wrong: trivial move.
Ruling: T4 adds `vendor/package.json` = {"type":"commonjs"} so createRequire loads SheetJS in Node; browser still uses <script> — keeps one file for both — cost: none.
Ruling: tidyText ties resolved by first-occurring trimmed spelling; [' Yes','yes','YES ','no'] → ['Yes','Yes','Yes','no'] — deterministic — cost: test tweak.
Ruling: bin labels: integer edges → `a–(b-1)` (e.g. 18–29), else `a to <b`; last bin `a+`; values below first edge → null — cost: cosmetic.
Ruling: T10 adds the `--planning` flag to make_reference.py — cost: none.
Ruling: user didn't answer confidence vs confidentiality → both built (already in spec).

## Tasks
Task 1: dispatched (base a00a319, implementer sonnet)
Task 1 implementer: DONE_WITH_CONCERNS (2a6a8bd, bf3d805, f299023)
Ruling: erfc via series+continued fraction instead of Cody — measured 1e-14 vs SciPy, still independent of Simpson check — cost if wrong: none observed.
Ruling: npm test uses glob "tests/*.test.js" (Node 22 dir arg fails) — cost: none.
Ruling: extra exports normalQuantileCheck/tQuantileCheck accepted (used by checked()) — reviewer may flag.
Task 1: complete (commits a00a319..f299023, review clean; minors deferred)
Deferred minors T1: test `close` absolute below 1; checked() tolerance absolute below 1 (tol*max(1,|x|)); shared lgamma in t primary/check; normalQuantile(1e-320)→NaN, zFor(1-1e-12) false ⚠; small test gaps; redundant Newton polish. → final review.
Task 2: dispatched (base f299023, sonnet)
Task 2 implementer: DONE (c94ebba)
Task 2 review: Needs fixes (2 Important: integer check tolerance; search reuses primary z)
Task 2: minor (deferred): allocate rejects zero-size groups / null entry TypeError; no warning when n > group size; tests missing (equal w/ remainder, zero-size, exact values, mean textbook, negative/NaN, method labels); allocate check tautological; Wilson snapped bound trivially ✓; n0/estimate unchecked (UI must label "not checked"); floor((lo+hi)/2) above 2^53.
Ruling: mean-case tiny-margin guard as margin/sd >= 0.0001 accepted — scale-free equivalent — cost: message wording.
Task 2: fix round 1/5 (2 addressed, 0 open; commits c94ebba..2994b6d)
Task 2: minor (deferred): exact compare can false-⚠ when n0 within ~1e-9 of an integer (primary rounds 1e-9 w/ z.value, search uses z.check + 1e-12 slack); mean-guard message via replace(); no test pins z.check use; report lacks pasted output.
Task 2: complete (commits f299023..2994b6d, review clean)
Task 3: dispatched (base 2994b6d, sonnet)
Task 3 implementer: DONE (6268e92)
Task 3 review: Needs fixes (1 Important: invalid option values accepted silently)
Task 3: minor (deferred): QUESTIONS test doesn't check option values; no census-over-stratified precedence test; wording overstates (census "removes sampling error entirely", simple random "fairest"); UI must attach "i" to method terms (T9).
Task 3: fix round 1/5 (1 addressed, 0 open; commits 6268e92..8d55a4a)
Task 3: complete (commits 2994b6d..8d55a4a, review clean)
Task 4: dispatched (base 8d55a4a, sonnet)
Task 4 implementer: DONE_WITH_CONCERNS (421e8af)
Ruling: numeric columns may hold stray non-numeric strings → T5/T7 must treat non-number values in number columns as missing for stats and surface them (carry into T5/T7 dispatch) — cost: none.
Ruling: blank lines skipped in single-column CSV accepted (edge) — cost: a lost empty row in 1-col files.
Task 4 review: Needs fixes (3 Important: mid-field quote corrupts file; unterminated quote silent; ragged extra cells dropped)
Ruling: warnings surfaced via new export `parseCSVReport(text) → {rows, warnings: string[]}`; `parseCSV` stays (returns rows) for interface stability; overflow cells get extra `Column N` columns (no data loss) — cost: T9 must show warnings.
Task 4: minor (deferred): missing tokens (NA) applied to text columns (Namibia); '1.,5'→1.5 lenient; unicode minus/1e3 → NaN untested; fromWorkbook raw:false loses precision & locale dates; delimiter detection first line only; single-col blank-line loss.
Task 4: fix round 1/5 (3 addressed, 0 open; commits 421e8af..ace5555)
Task 4: minor (deferred): quote after leading space is literal (`, "x,y"` splits); "Row N" counts table rows not physical lines.
Task 4: complete (commits 8d55a4a..ace5555, review clean)
Task 5: dispatched (base ace5555, sonnet)
Task 5 implementer: DONE (1b5d75f)
Task 5: minor (deferred, HIGH PRIORITY for final review — user likely German): privacy header false negatives (Telefonnummer, Handynummer, Firstname/Lastname/Surname/Familienname, Kundennummer, KundenID/UserID camelCase, Geburtsdatum, Straße); numeric phone columns never value-scanned; blank strings dilute 50% share; maskColumn masks ''; fillMissing 'value' unvalidated & type not updated; missing tests null vs "null", 7+digit ID false positive.
Task 5: complete (commits ace5555..1b5d75f, review clean)
Task 6: dispatched (base 1b5d75f, sonnet)
Task 6 implementer: DONE (0efbd9e); controller appended test output to report
Task 6: minor (deferred): recode on all-null number column flips type to text; deriveColumn b missing/numeric-string → unhelpful "no column called undefined"; deriveColumn doesn't trim name (bypasses dup check); test gaps (decimal-comma filter value, non-numeric value on numeric op, stray 'n/a' after recode).
Task 6: complete (commits 1b5d75f..0efbd9e, review clean)
Task 7: dispatched (base 0efbd9e, sonnet)
Task 7 implementer: DONE (e47d7fe). Ruling: groupMeans natural-sort order accepted (consistent with crosstab).
Task 7 review: Needs fixes (1 Important: frequencies empty → false ⚠ percentCheck)
Task 7: minor (deferred): stale groupMeans comment; test gaps (sd 0, negatives, n=2, duplicates, mixed crosstab); crosstab doesn't report dropped null rows; overflow edge.
Task 7: fix round 1/5 (1 addressed, 0 open; commits e47d7fe..5af4156)
Task 7: complete (commits 0efbd9e..5af4156, review clean)
Task 8: dispatched (base 5af4156, sonnet)
Ruling (T8): sectionHTML badge: Checked given → ✓/⚠; numeric value with no Checked → "not checked"; text value → no badge — honors "not checked never silently omitted".
Task 8 implementer: DONE (be725cf)
Task 8: minor (deferred): "every number calculated twice" contradicts "not checked"; "can be trusted" overclaims; CI/margin glossary not tied to confidence level; numeric-looking strings reformatted ('007'→7, '0x10'→16) & labelled not checked; formatNumber tiny → 0 (1e-7), 1e21 exp notation; null row throws; print CSS lacks break-inside/print-color-adjust/@page; no attr-escape test for method name.
Task 8: complete (commits 5af4156..be725cf, review clean)
Task 9: dispatched (base be725cf, opus — multi-file UI integration)
Task 9 implementer: DONE_WITH_CONCERNS (481f08b, 20da5e6, 1383e22)
Task 9 review: Needs fixes (2 Important: stale analysis results shown/exported with ✓; crosstab row % without status)
Ruling: stale fix = store analysis inputs (kind, columns, confidence) and recompute on render and export; if a column vanished, show plain message and exclude from export — results always match current data — cost: recompute time (small).
Task 9: minor (deferred, HIGH PRIORITY for final review): recode inputs leak across column switch (could recode wrong column).
Task 9: minor (deferred): crosstab/allocation check values not independent; non-Range errors not console.error'd; start notice blames file:// for any error; start.sh python2 fallback / port in use; blob URLs not revoked; ✓ on tiny-group wide CIs.
Task 9: fix round 1/5 (2 addressed, 0 open; commits 1383e22..8bef5ef)
Task 9: minor (deferred): describe/group on column whose type changed to text may give meaningless block without message (unverified); keep() message regex brittle with ": " in column names.
Task 9: complete (commits be725cf..8bef5ef, review clean)
Task 10: dispatched (base 8bef5ef, sonnet)
Task 10 implementer: DONE (6109ab5)
Task 10 review: Approved w/ 2 Important README wording findings (tolerance overstated; "not checked" example) → fix round 1
Task 10: minor (deferred): double-click start.sh unreliable (say ./start.sh, chmod +x first); start.bat accepts Python 2; mention pip install scipy; shared ceil(round) trick; stderr hint.
Task 10: fix round 1/5 (2 addressed, 0 open; commits 6109ab5..f86bbc6) — controller confirmed tolerances in src: 0 / 1e-6 / 1e-9 only.
Task 10: complete (commits 8bef5ef..f86bbc6, review clean)
Final review: dispatched (opus)
Final review: With fixes — 1 Critical (Excel raw:false changes numbers), 6 Important (privacy scan misses + no generic mask/remove; recode leak; per-cell separator guessing; numeric-looking labels reformatted & leading-zero PLZ; overclaiming wording; equal allocation n > group size).
Ruling: supersede T4 per-cell decimal ruling → decimal convention decided once per column in fromRows from evidence; ambiguous columns (all d.ddd / d,ddd) get a Collect warning — German data likely — cost: more complex loader.
Ruling: privacy scan may over-flag (e.g. Produktname) — false positive only warns; false negative leaks personal data — cost: occasional dismissable warning.
Final fix wave: dispatched (opus, base f86bbc6)
Final fix wave: DONE_WITH_CONCERNS (8bd14a9..ca58e2f); unit 122/122, e2e 19/19, verify 16/16
Ruling: report badge rule changed — number-looking strings are text (no badge); only real numbers get "not checked" — needed for finding 5 — cost: a string-typed number column would show without "not checked" (types are detected at load, so numeric columns hold numbers).
Ruling: design spec left as historical document (still says "every number double-checked") — README/report are user-facing truth — cost: none for users.
Final re-review: Clean (7/7 addressed). New minors: privacy over-match (Mobilität, Handynutzung, Steuern, Geburtenrate, Straßenbahn, Produktname); single leading-zero value turns numeric column to text silently; ambiguous warning quotes dot example for comma columns; numbers in text columns re-parsed on re-type (extreme only).
Residual (surface to user): German thousands-only columns (2.500, 3.000) read as 2.5/3 with only a Collect warning, then ✓ downstream.
