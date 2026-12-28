# Topic Finder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an optional first step, Topic, to the Data Analysis Tool. It suggests a topic, a key question in standardised (published) wording, and named public data sources from a verified built-in catalogue. The chosen topic flows into Plan, Analyse and the report.

**Architecture:**
- **Catalogue:** pure data split by subject area (`src/catalogue/*.js`).
- **Logic:** `src/topics.js` handles listing, search, validation and report blocks.
- **Link dates:** the verified dates live in a generated `src/catalogue/verified.js`, maintained by the developer script `scripts/check_links.mjs`.
- **Interface:** `src/ui/topics.js` is the step; `src/app.js` holds `state.topic`; Plan and Analyse show a banner.

**Tech Stack:** vanilla JS ES modules, no build step, Node 22 `node --test`, Playwright + Firefox for e2e (dev only).

**Spec:** `docs/superpowers/specs/2026-12-28-topic-finder-design.md`. The decisions section at its end is binding. The parent spec is `docs/superpowers/specs/2026-12-28-data-analysis-tool-design.md`.

## Global Constraints

- **Offline app:**
  - the CSP in `index.html` stays exactly as it is, including `connect-src 'none'`
  - the app makes no network requests
  - source links are plain `<a href target="_blank" rel="noopener noreferrer">`, opened only when the user clicks them
- **Dependencies:** no new runtime dependency and no build step. Node built-ins only in scripts (`fetch` from Node 22).
- **Language:** plain language for non-specialists. Every new technical term shown with an "i" button has an entry in `src/help.js` `GLOSSARY`, so the e2e `missingTerms()` check passes.
- **Standardised wording:**
  - Copied word for word from an official questionnaire document that the implementer fetched, and that document URL is recorded in `standardQuestion.document`.
  - Never paraphrased, translated or written from memory.
  - If it can't be verified, `standardQuestion: null`.
  - `wordingDe` only from an official German questionnaire.
- **Sources:** 2–3 per topic, https URLs only, `access` ∈ `free` | `registration` | `request`.
- **Catalogue size:** 40–60 topics in total across the 7 areas `health`, `work`, `education`, `environment`, `housing`, `society`, `population`. Each area has at least 4 topics.
- **Analysis ids** ∈ `describe` (button "Summary of numbers"), `frequencies` ("Count the answers"), `crosstab` ("Make a crosstab"), `groupMeans` ("Average by group").
- **Existing behaviour stays the same:**
  - Section titles `1 · Plan your study` … `6 · Report: notes and conclusions` are unchanged.
  - The Topic section is titled `Topic and question` without a number, and appears first in the full report only when a topic is chosen.
  - Existing unit tests and e2e checks stay as they are. The only allowed e2e change is the start step: the app now opens on Topic, so existing steps navigate to Plan first.
- **Network in tests:** none in unit or e2e tests. Only `npm run check-links` uses the internet.

## Review Focus

1. **A wording that looks standardised but isn't verbatim.** Every content-task report quotes the fetched document passage for each item, and the reviewer re-fetches at least 3 per task and compares them word for word.
2. **A source URL that is dead, redirects to another site, or points to the wrong dataset.** The content tasks run `check-links`, and the reviewer opens a sample.
3. **No topic chosen.** Every step, export and the full report work exactly as before, with no "Topic and question" section. Tested in Task 7.
4. **The chosen topic changes after analyses exist.** The banner updates and nothing else is touched. Tested in Task 7.
5. **Search with no hits, or with an umlaut or mixed case** ("Gesundheit", "LEBEN", "über") shows a friendly "No topics match" message and never errors. Tested in Task 1 and Task 7.

## Content procedure (binding for Tasks 3–5)

Each area gets 6–9 topics (40–60 total). Web access is required. Each content task modifies only its own `src/catalogue/<area>.js` files plus `src/catalogue/verified.js`.

**Sources to prefer:**
- European Social Survey (ESS) questionnaires
- GESIS (ALLBUS, ISSP, EVS)
- SOEP
- Eurostat (EU-SILC, LFS, EHIS, database tables)
- Destatis / GENESIS-Online
- RKI (GEDA)
- BIBB / DZHW / NEPS
- OECD Data Explorer
- World Bank WDI
- WHO GHO
- UBA (Umweltbundesamt)
- data.europa.eu

- [ ] **Step 1: Choose topics.** For each area, pick 6–9 topics that a non-specialist could study and that have real public data. Write them as plain JS objects in the Task 1 shape.
- [ ] **Step 2: Standardised questions.** For each topic with a survey item, fetch the official questionnaire or codebook. Copy the question text and answer scale verbatim, and record `survey`, `year`/round, `item` code and `document` URL. In the report file, quote the exact passage you copied from, for every item. If the document can't be fetched, or the wording can't be found in it, set `standardQuestion: null` and say why in the report.
- [ ] **Step 3: Sources.** Add 2–3 sources per topic, each a real landing page for that dataset or table (not a site's home page). Write `coverage` (countries, years) and `access` from what the page itself says.
- [ ] **Step 4: Verify links.**
  - Run `npm run check-links -- --write`.
  - Fix or replace every `FAILED` link and re-run.
  - For `CHECK BY HAND` links, open them with the web tool. If the page is right, set today's date in `verified.js` by hand and list them in the report.
- [ ] **Step 5: Run** `npm test`. Expected: pass. In Tasks 3–4, also run `node -e` with `validateCatalogue(undefined, undefined, {minTopics:0,maxTopics:99,minPerArea:0})` filtered to this task's areas → no problems.
- [ ] **Step 6: Commit** `git commit -m "Topic finder: <areas> topics"`

---

### Task 1: Catalogue schema, topics logic and validator

**Files:**
- Create: `src/topics.js`, `src/catalogue/index.js`, `src/catalogue/verified.js`, plus seven area files `src/catalogue/{health,work,education,environment,housing,society,population}.js` (each `export default []` for now)
- Test: `tests/topics.test.js`

**Interfaces:**
- **Produces:** the topic object shape, binding for Tasks 3–6:
  ```
  { id: 'kebab-case', area: '<area id>', title: string, researchQuestion: string,
    standardQuestion: null | { wording: string, wordingDe?: string, scale: string,
      survey: string, item: string, year: string, document: 'https://…' },
    variables: [{ name: string, type: 'number'|'category', note?: string }],   // ≥ 2
    analyses: [{ id: <analysis id>, hint: string }],                           // ≥ 1
    sources: [{ name, publisher, url: 'https://…', coverage, access, format? }], // 2–3
    notes: string }                                                            // non-empty
  ```
- `src/catalogue/verified.js`: `export const VERIFIED = { '<url>': 'YYYY-MM-DD', … }`. It is generated or edited by Task 2's script, and it covers every source `url` and every `standardQuestion.document`.
- `src/catalogue/index.js`:
  - `export const AREAS = [{id:'health',label:'Health'},{id:'work',label:'Work & income'},{id:'education',label:'Education'},{id:'environment',label:'Environment & energy'},{id:'housing',label:'Housing & living'},{id:'society',label:'Society & opinions'},{id:'population',label:'Population & demographics'}]`
  - `export const CATALOGUE = { areas: AREAS, topics: [...all area files] }`
  - `export { VERIFIED }`
- `src/topics.js` exports:
  - `ANALYSES`: `{ describe:'Summary of numbers', frequencies:'Count the answers', crosstab:'Make a crosstab', groupMeans:'Average by group' }`
  - `areas(cat = CATALOGUE) → [{ id, label, count }]`
  - `topicsIn(areaId, cat) → topic[]`, sorted by title with `localeCompare(…,'de')`
  - `searchTopics(text, cat) → topic[]`:
    - case-insensitive, accent-tolerant via `normalize('NFD')` with diacritics removed, so "uber" finds "über"
    - matches title, researchQuestion, standardQuestion.wording/wordingDe, and source names and publishers
    - empty or whitespace text returns all topics
  - `getTopic(id, cat) → topic | null`
  - `verifiedDate(url, verified = VERIFIED) → string | null`
  - `validateCatalogue(cat = CATALOGUE, verified = VERIFIED, { minTopics = 40, maxTopics = 60, minPerArea = 4 } = {}) → string[]`. Each problem is plain text naming the topic id and the field. It checks every rule in the shape above, plus:
    - unique ids
    - the area exists
    - https on `url` and `document`
    - a valid ISO date in `VERIFIED` for every url and document, not later than today
    - the counts
  - `cardBlocks(topic, verified = VERIFIED) → blocks[]` in the `report.js` block format:
    1. heading `Topic: <title>`, rows `[['Area', label], ['Research question', …]]`
    2. heading `Standardised question`, with rows for wording, German wording (if present), answer scale, source (`<survey>, <year>, item <item>`) and questionnaire link. When `standardQuestion` is null: note `No standard survey question: this topic uses official statistics.`
    3. heading `Variables you need`, table head `['Variable','Type','Note']`
    4. heading `Suggested analyses`, rows `[ANALYSES[id], hint]`
    5. heading `Data sources`, table head `['Source','Publisher','Coverage','Access','Link','Last checked']`. Access is shown as `Free download` / `Free with registration` / `On request`. The date comes from `verified`, or `not checked yet`.
    6. a note with `notes`

- [ ] **Step 1: Write the failing tests** in `tests/topics.test.js`, using a small fixture catalogue built in the test: 7 areas, 2 valid topics, and the counts passed as `{minTopics:1,maxTopics:10,minPerArea:0}`.
  - `validateCatalogue(fixture, fixtureVerified, opts)` → `[]`
  - Each of these breakages produces a problem string containing the topic id:
    - missing `researchQuestion`
    - 1 source
    - 4 sources
    - `http://` url
    - `access: 'maybe'`
    - analysis id `regression`
    - unknown area
    - duplicate id
    - a url missing from verified
    - verified date `2026-13-01`
    - a future verified date
    - `standardQuestion` without `scale`
    - 1 variable
  - With default options, the fixture fails with a problem mentioning `40`.
  - `searchTopics('LEBEN', fx)` finds a topic titled "Lebenszufriedenheit"; `searchTopics('uber', fx)` finds "über"; `searchTopics('zzz', fx)` → `[]`; `searchTopics('  ', fx).length === 2`.
  - `topicsIn` sorts by title, and `getTopic('nope')` → `null`.
  - `cardBlocks` returns the 6 headings in order. With `standardQuestion: null` it returns the official-statistics note. A url missing from verified shows `not checked yet`.

- [ ] **Step 2: Run** `node --test tests/topics.test.js`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the files and interfaces above.
- [ ] **Step 4: Run** `npm test`. Expected: all pass. The real catalogue isn't validated yet; Task 3 adds that test.
- [ ] **Step 5: Commit** `git commit -m "Topic finder: catalogue schema, search and validator"`

### Task 2: Link checker script

**Files:**
- Create: `scripts/link-rules.mjs` (pure), `scripts/check_links.mjs`
- Modify: `package.json` (`"check-links": "node scripts/check_links.mjs"`)
- Test: `tests/link-rules.test.js`

**Interfaces:**
- **Consumes:** `CATALOGUE`, `VERIFIED` from `src/catalogue/index.js`.
- **Produces** `link-rules.mjs` exports:
  - `classify({ status, startUrl, finalUrl, error }) → 'ok' | 'failed' | 'manual'`:
    - `ok`: 2xx with the same registrable site (compare hostnames after stripping a leading `www.`; a subdomain of the same site counts as same, e.g. `www-genesis.destatis.de` vs `destatis.de`)
    - `failed`: 2xx on another site, 404/410, any other 4xx/5xx except below, or a network error
    - `manual`: 401/403/429
  - `allLinks(cat) → [{ url, topicIds: string[] }]`: unique source urls and `standardQuestion.document` urls
  - `updatedVerified(verified, results, today) → object`: sets `today` only for `ok` results and keeps every other entry unchanged
  - `renderVerified(obj) → string`: the JS module text, sorted keys, header comment "Generated by npm run check-links --write; manual-check dates may be edited by hand."

- [ ] **Step 1: Write failing tests** in `tests/link-rules.test.js`:
  - `classify({status:200,startUrl:'https://www.destatis.de/a',finalUrl:'https://www-genesis.destatis.de/b'})==='ok'`
  - status 200 with final `https://example.com/` → `'failed'`
  - 404 → `'failed'`; 403 → `'manual'`; 429 → `'manual'`; `{error:'ECONNRESET'}` → `'failed'`
  - `allLinks` de-duplicates across topics and includes document urls
  - `updatedVerified` changes only ok urls and keeps the manual ones' old dates
  - `renderVerified` output, when imported via a data: URL, equals the input object
- [ ] **Step 2: Run** `node --test tests/link-rules.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `link-rules.mjs`, then `check_links.mjs`:
  - **Requests:** GET with `redirect: 'follow'`, a 20 s timeout via `AbortSignal.timeout`, `User-Agent: data-analysis-tool-link-checker`, at most 4 requests at once.
  - **Output:** one line per link `OK|FAILED|CHECK BY HAND  <url>  (<topic ids>)`, then a summary.
  - **Exit code:** 1 if any link failed.
  - **`--write`:** rewrites `src/catalogue/verified.js` via `updatedVerified`/`renderVerified`.
- [ ] **Step 4: Run** `npm test` (pass) and `npm run check-links` (empty catalogue → "0 links checked", exit 0).
- [ ] **Step 5: Commit** `git commit -m "Topic finder: link checker"`

### Task 3: Catalogue content: health and work & income

Follow the Content procedure for areas `health` and `work`. Files: `src/catalogue/health.js`, `src/catalogue/work.js`, `src/catalogue/verified.js`.

### Task 4: Catalogue content: education, environment & energy, housing & living

Follow the Content procedure for areas `education`, `environment`, `housing`. Files: `src/catalogue/education.js`, `src/catalogue/environment.js`, `src/catalogue/housing.js`, `src/catalogue/verified.js`.

### Task 5: Catalogue content: society & opinions, population, and full-catalogue test

Follow the Content procedure for areas `society` and `population`. Files: `src/catalogue/society.js`, `src/catalogue/population.js`, `src/catalogue/verified.js`; Create `tests/catalogue.test.js`: `validateCatalogue()` with default options returns `[]` (assert message lists the problems). If the total is below 40 or an area below 4, add topics to the thinnest areas following the same procedure.

### Task 6: Topic step UI and app wiring

**Files:**
- Create: `src/ui/topics.js`
- Modify: `src/app.js`, `src/help.js`, `styles.css`

**Interfaces:**
- **Consumes:** `areas`, `topicsIn`, `searchTopics`, `getTopic`, `cardBlocks`, `verifiedDate` from Task 1, and `h`, `field`, `button`, `card`, `info`, `remember`, `remembered`, `showBlocks` from `src/ui/dom.js`.
- **Produces:**
  - `state.topic`: a topic id or `null`; the initial `state.step` is `'topic'`.
  - `ctx.setTopic(id | null)`: sets it, flashes `Topic chosen: <title>` (or `Topic cleared.`), and re-renders.
  - `src/ui/topics.js` exports `TITLE='Find a topic'`, `LEAD='Not sure what to study? Pick a subject area to get a topic, a tested survey question and where to find data. This step is optional.'`, `render`, `section`, `status`.
- **STEPS:** `{ id: 'topic', label: 'Topic', mod: topics }` comes first. `STATUS_TEXT.optional = 'optional'`. `status()` returns `'done'` when a topic is chosen, else `'optional'`.
- **Sections:** `section(ctx)` returns `null` when no topic is chosen, else `{ title: 'Topic and question', blocks: cardBlocks(topic) }`. `ctx.sections()` filters out `null`. `exportSection('topic')` with no topic exports a section with heading `No topic chosen` and note `No topic was chosen in the Topic step.`
- **Screen:**
  - A search field `#topic-search` (label "Search all topics") above a list of area buttons `#area-<id>` showing `<label> (<count>)`.
  - Choosing an area, or typing, lists topic buttons `#topic-<id>` with title and research question.
  - With no hits, shows `No topics match "<text>". Try a shorter word or pick an area.`
  - Choosing a topic shows its card with the `cardBlocks` content. On screen, source links are real `<a>` elements with `target="_blank" rel="noopener noreferrer"`, and the German wording carries `lang="de"`.
  - The card has buttons `#use-topic` ("Use this topic"), `#plan-survey` ("Plan my own survey") and, when a topic is chosen, `#clear-topic` ("Clear topic").
  - "Plan my own survey" does three things: `setTopic(id)`; `remember('plan-tab','sample')`; forget the remembered sample-size inputs so the defaults 95 %, ±5 %, 50 % and an empty population show; then `ctx.go('plan')`.
- **Glossary** (`help.js`): adds `standardised question` and `official statistics`, used by "i" buttons on the card.

- [ ] **Step 1: Write the failing test** (pure part) in `tests/topics.test.js`: a `section()`-style helper is not needed; instead assert that `cardBlocks` source rows contain the url as plain text. The UI is covered by Task 6 e2e.
- [ ] **Step 2: Run** `npm test`. Expected: the new assertion fails if not yet true; otherwise note it.
- [ ] **Step 3: Implement** the UI and wiring above.
- [ ] **Step 2: Run** `npm test` (pass), then `npm run e2e`. Existing steps may fail only because the app now opens on Topic; fix them by navigating with `go('plan')` first, and change nothing else.
- [ ] **Step 3: Commit** `git commit -m "Topic finder: Topic step"`

### Task 7: Banners, hand-off, e2e and README

**Files:**
- Modify: `src/ui/plan.js`, `src/ui/analyse.js`, `tests/e2e/smoke.mjs`, `README.md`

**Interfaces:**
- **Consumes:** `state.topic`, `getTopic`, `ANALYSES`.
- **Produces:** a shared banner helper `topicBanner(ctx) → Element | null` in `src/ui/topics.js`. It shows `Your topic: <title>`, the research question, `Suggested: <ANALYSES names joined by " · ">`, and a link button "Change" that goes to Topic. Its id is `#topic-banner`, and it is used at the top of Plan and Analyse.

- [ ] **Step 1: Add e2e steps** to `tests/e2e/smoke.mjs` (they fail first):
  - **No topic:**
    - The Topic step shows 7 area buttons.
    - Full report HTML does not contain `Topic and question`.
    - `#topic-banner` is absent in Plan.
  - **Search:** "LEBEN" lists at least one topic; "zzzz" shows the `No topics match` text.
  - **Choosing a card:**
    - Pick the first area and its first topic.
    - The card shows 2–3 source links, each with `target="_blank"` and `rel` containing `noopener`.
    - "Plan my own survey" lands on Plan with the Sample size tab selected, `#ss-margin` value `5`, `#ss-p` value `50`, and the banner visible.
  - **Analyse:** after loading the fixture, the banner shows; after choosing a different topic, its title changes.
  - **Report:** contains `Topic and question` before `1 · Plan your study`.
  - **Clearing:** "Clear topic" removes the banner and the report section.
  - **Network:** the existing "no requests outside 127.0.0.1" assertion still passes.
- [ ] **Step 2: Run** `npm run e2e`. Expected: the new steps fail.
- [ ] **Step 3: Implement** the banner and its use in Plan and Analyse.
- [ ] **Step 4: README:**
  - a "Find a topic" section in user language: what a card contains, that wording is copied from official questionnaires, what "Last checked" means, and that links open the publisher's website in the browser
  - the developer command `npm run check-links [-- --write]`
- [ ] **Step 5: Run** `npm test`, `npm run e2e` and `npm run verify`. Expected: all pass.
- [ ] **Step 6: Commit** `git commit -m "Topic finder: banners, hand-off, docs"`
