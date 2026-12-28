# Data Analysis Tool

A guided tool that takes you through a small data project from start to finish: planning how much data you need, loading it, cleaning it, preparing it, analysing it and writing a report. It is made for people who are not statisticians. Every technical term has a small **i** button that explains it in plain words, and key numbers are calculated twice, by two different methods, so you can see whether they agree.

## Starting the tool

You need **Python 3** on your computer (it is only used to show the tool in your browser). To check, open a terminal (Windows: Command Prompt) and type `python3 --version` (on Windows try `py --version`). If you see a version number starting with 3, you are ready. Otherwise install Python from https://www.python.org/.

- **Linux / macOS:** open a terminal in this folder and run `./start.sh` (double-clicking often opens a text editor instead). If it says permission denied, run `chmod +x start.sh` once.
- **Windows:** double-click `start.bat`.

Your browser opens at `http://127.0.0.1:8765/`. Keep the terminal window open while you work; close it (or press Ctrl+C) to stop the tool.

## The six steps

1. **Plan** – Work out how many people or records you need (sample size), how precise your results will be (margin of error), how to split a sample across groups, and which way of collecting data fits your question.
2. **Collect** – Load your data: choose a CSV or Excel file (`.csv`, `.txt`, `.tsv`, `.xlsx`, `.xlsm`, `.xls`, `.ods`) or paste it in. The first row must hold the column names. European-style CSV (semicolons, decimal commas) works.
3. **Clean** – Find and fix duplicates, missing values, outliers and messy text, and get a warning if the data looks like it contains personal information. Every change can be undone.
4. **Process** – Rename columns, regroup answers, filter rows and create new columns.
5. **Analyse** – Summaries, frequency tables, cross-tabulations and group comparisons, with confidence ranges.
6. **Report** – Add your own conclusions and open the full report to print or save as PDF, or download it as an HTML file. Each step also has its own export button for just that section.

## Find a topic (optional first step)

If you are not sure what to study, the **Topic** step comes first (it is not numbered and you can skip it). Pick one of seven subject areas or search all topics, then open a topic card. A card contains:

- a **research question** in plain words;
- a **standardised question**: wording from a published survey, with its answer scale and a link to the questionnaire. Where no suitable survey question exists, the card says so and points to official statistics instead;
- the **variables you need**, the **analyses** the tool suggests (named like the buttons in the Analyse step), and **2–3 data sources** with publisher, coverage and whether access is free, needs registration or is on request.

"Use this topic" keeps the topic in the Plan and Analyse steps (a banner with a "Change" button) and adds a "Topic and question" section at the start of the full report. "Plan my own survey" also opens the Plan step with the usual sample size settings. "Clear topic" removes everything again; without a topic, all steps and the report work exactly as before.

Good to know:

- **The wording is copied** from official questionnaires, mostly European Social Survey (ESS) Round 11, some Round 5 and Round 8. The German wording comes from the German ESS Round 11 questionnaire published on ESS ERIC's release storage. It is never paraphrased or translated by this tool.
- **"Last checked"** is the date the link was last confirmed to work by `npm run check-links`. It does not prove that the page content is unchanged.
- The topic texts and the search are in **English**; German appears only in the copied German question wording.
- **Links open the publisher's website in your browser.** That is the only time the tool goes online, and only when you click a link. The tool itself makes no network requests.

## What ✓ and ⚠ mean

Key numbers are calculated **twice, by two different methods**, and the results are compared.

- **✓** – the two calculations agree. It does not check whether the data itself is right – check your data in the Clean step.
- **⚠** – the methods disagree. Do not use the number yet: re-check your inputs (a typo, a column read as the wrong type, an unusual value), try again, and if the warning stays, treat the result as unreliable.
- **not checked** – no second calculation exists for this number (values the tool did not calculate a second way, for example a number you typed in or a simple count). It is shown openly, never hidden.

## How the double-checking works

For each statistic the tool uses one method (usually a standard formula) and a second, independent route (for example a search that finds the smallest sample size meeting your target, or solving the same equation numerically). Whole numbers such as sample sizes must match exactly. Other numbers must agree to within a tiny tolerance: at most about one part in a million, and much tighter (about one part in a billion) for most planning and summary calculations. In addition, the tool's calculations were tested against SciPy, a widely used scientific library: `npm test` runs the unit tests with SciPy reference values, and `npm run verify` recomputes headline planning values with SciPy and compares them.

## Privacy

Your data stays on your computer. The tool makes **no network connections** while running (everything it needs, including the Excel reader, ships in this folder). The small local server listens on `127.0.0.1` only, so other computers cannot reach it.

## Limitations

- No weighting and no regression; this is a tool for descriptive statistics, intervals and sample planning.
- Excel files: only the **first sheet** is loaded. Numbers are read as the **stored value**, not as displayed (a cell showing 13% holds 0.125, a cell showing 1,234 holds 1234); dates become `YYYY-MM-DD`; TRUE/FALSE cells become the text TRUE / FALSE.
- Numbers with separators (CSV, pasted text): the tool decides per column whether `,` or `.` is the decimal mark, from values like `12,5` or `1.234,56`. If a column only has values like `1.234`, it cannot tell and shows a warning in the Collect step. Values with a leading zero (postcodes like 01067, codes like 007) are kept as text.
- Very small groups give very wide ranges – that is honest, not a bug.
- Automated browser testing was done in **Firefox only**; other modern browsers should work but were not tested that way.

## For developers

No build step; plain ES modules. Requires Node 22+ for the tests.

- `npm test` – unit tests (Node's built-in runner) for all pure modules in `src/`.
- `npm run e2e` – end-to-end smoke test in Firefox via Playwright. First run `npm install` and `npx playwright install firefox`.
- `npm run verify` – compares `src/planning.js` against SciPy (needs `python3` with SciPy: `pip install scipy`; exits 1 on any mismatch).
- `npm run check-links [-- --write]` – opens every topic source link (needs internet; the only command that does) and reports links that fail or lead to another site. With `--write` it stores the date of each working link in `src/catalogue/verified.js`, which is the "Last checked" date shown on topic cards. Links reported as "CHECK BY HAND" must be opened and judged by a person.
- `docs/superpowers/topic-finder-evidence/` – where each standardised question wording was copied from (quoted questionnaire text and links).
- `python3 scripts/make_reference.py` regenerates `tests/fixtures/reference.json`; `--planning` prints the SciPy planning values as JSON.

Layout: `index.html`, `styles.css`; `src/*.js` pure logic (`check.js`, `distributions.js`, `planning.js`, `advisor.js`, `dataset.js`, `clean.js`, `process.js`, `analyze.js`, `report.js`, `help.js`, no DOM access); `src/topics.js` and `src/catalogue/*.js` the topic catalogue (pure data and search); `src/app.js` and `src/ui/*.js` the interface; `vendor/` SheetJS; `tests/` unit tests, `tests/e2e/` browser test; `scripts/` reference/verification scripts; `start.sh`, `start.bat` launchers; `docs/` spec and plan.

## License

MIT — see [LICENSE](LICENSE). The bundled Excel reader (SheetJS, `vendor/xlsx.full.min.js`) is licensed under Apache-2.0; see `vendor/README.md`.
