# Topic Finder: design

**Status:** approved in conversation on 2026-12-28 ("sounds good").
**Builds on:** the Data Analysis Tool (`2026-12-28-data-analysis-tool-design.md`), whose rules still apply. These include offline only, plain language for non-specialists, ✓/⚠/"not checked", per-step export and no build step.

## Intent

People who want to analyse data often get stuck before they start. They don't know what to study, how to ask about it, or where the data comes from. The Topic Finder answers those three questions with a **topic**, a **key question** in standardised (tested, published) wording, and **data set sources**. The user then carries that straight into the existing tool: they either plan their own survey or download one of the named datasets and load it in Collect.

## Goals

- A new first step, **Topic**, placed before Plan in the same app, with the same look, help "i" buttons and export.
- The user picks a **subject area**, then a **topic**, and gets a **key question card**. A text filter can search across all topics.
- Each card contains:
  - **Research question:** plain language, for example "How satisfied are people with their lives, and does it differ by age?"
  - **Standardised question:** the exact wording and answer scale of a published survey item, named with its source survey, item code and questionnaire year (for example ESS `stflife`, 0–10 scale). The English wording is copied word for word from the official questionnaire. German wording is included only when it comes from an official German questionnaire (for example ALLBUS or the German ESS version). It is never translated by us.
  - **Variables needed:** the measure plus typical breakdowns (age, sex, region…), each with a suggested type (number, category).
  - **Suggested analyses:** the existing Analyse features to use, for example "Frequencies of the answer", "Group means by age band".
  - **Data sources:** 2–3 named public sources, each with:
    - link
    - who publishes it
    - coverage (countries, years)
    - access: free download / free with registration / on request
    - format, if known
    - the date the link was last verified
  - **Notes:** caveats in plain language, for example "self-reported", "wording changed in 2010".
- The **catalogue** has 40–60 topics across these areas: health, work & income, education, environment & energy, housing & living, society & opinions, population & demographics. Sources should be both German (Destatis/GENESIS, GESIS/ALLBUS, SOEP, RKI, BIBB…) and international (ESS, Eurostat, OECD, World Bank, WHO, ISSP, EVS/WVS…).
- **Hand-over to the analysis tool:**
  - **"Use this topic"** stores the chosen card in app state. The Plan and Analyse steps then show a small banner with the topic, the key question and the suggested analyses.
  - **"Plan my own survey"** stores the card and opens Plan → Sample size with the usual defaults (95% confidence, ±5%, p = 0.5). Defaults only; nothing is invented.
  - The chosen card appears as the first section, **"Topic and question"**, in the full report. The card can also be exported on its own, like the other steps.
- **Checking:** "double-check" here means the catalogue is verified, not calculated:
  - Unit tests validate every card: all fields present, answer scale given, 2–3 sources, an https link each, valid access value, verified date, no duplicate ids, every suggested analysis names a real Analyse feature.
  - `npm run check-links` is a developer script, run by hand (needs internet), that requests every source link and reports any dead links or redirects to another site. The app itself still makes no network requests.
  - Each standardised wording records its exact source (survey, round or year, item code, questionnaire document URL), so anyone can check it.
- The card shows its sources as "Verified <date>"; it never claims more than that.

## Non-goals

- No live search of data portals and no AI-generated questions inside the app.
- No downloading or importing datasets automatically. The user downloads them and uses Collect.
- No full questionnaire builder; copy and export only.
- No user-editable catalogue in the app. Developers can extend it in the data file.

## Anti-goals (failure even if it "works")

- Question wording that is paraphrased or made up but shown as standardised.
- A source link that is dead or points somewhere else, but shown as verified.
- Breaking the offline promise (CSP `connect-src 'none'` stays).
- Breaking any existing step, test or export.

## Approaches considered

1. **New step inside the existing app, with a built-in catalogue.** One app, one start script, and the chosen topic flows directly into Plan, Analyse and the report. It stays offline. *Chosen.*
2. **A separate small app that exports a file the analysis tool imports.** This is looser coupling, but it means two apps to start and an import step for non-specialists. Rejected because it isn't as easy to use.
3. **Live search of dataset portals (GESIS, Eurostat APIs).** Always current, but it needs the network, which breaks the privacy promise, and results vary in quality. Rejected.

## Shape (decided)

- `src/catalogue.js`: pure data, `export const CATALOGUE = { areas: [...], topics: [...] }`.
- `src/topics.js`: pure functions: listing areas and topics, filtering by text, getting a card, `validateCatalogue(cat) → problems[]`, and plain-text and HTML block output for a card that reuses the `report.js` blocks.
- `src/ui/topics.js`: the Topic step. `app.js` gets a `topic` step first and `state.topic`.
- Plan and Analyse show the banner, and Report includes the section.
- `scripts/check_links.mjs` → `npm run check-links`.
- Tests: `tests/topics.test.js`, `tests/catalogue.test.js`, and new e2e steps covering choosing a topic, filtering, "Plan my own survey" landing in sample size, the banner showing in Analyse, and the report containing the section.

## Left to the builder

The exact topic list within the areas and counts above, card layout details, banner styling, and filter matching (case-insensitive, matches titles, questions and source names).

## Decisions after the builder check (my calls, made on 2026-12-28)

1. **Content research is part of the build.** The builder uses the web to read the official questionnaires and source pages. A standardised question goes on a card only if its wording was copied from an official document that was actually fetched; that document's URL is recorded. If a wording can't be verified, the card ships without a standardised question. It is never shown paraphrased.
2. **The standardised question is optional per card.** Topics that rest on official statistics (for example housing costs or emissions) have no survey item. For these the card says "No standard survey question: this topic uses official statistics". Required on every card: id, area, title, research question, variables, suggested analyses, 2–3 sources and notes.
3. **Suggested analyses are ids that map to the existing Analyse buttons:** `describe` (Summary of numbers), `frequencies` (Count the answers), `crosstab`, `groupMeans` (Average by group). Each id comes with a short plain-text hint, for example "by age band, made in Process". The validator rejects unknown ids. The banner shows them as text only; it doesn't preselect columns.
4. **Step flow:**
   - The app opens on Topic. Topic is optional: it shows "optional" until a card is chosen, then "done", and every other step works without it.
   - The full report includes "Topic and question" only when a card was chosen.
   - Existing e2e steps may be updated for the shifted step numbers. Their checks must otherwise stay the same.
5. **German wording**, when it comes from an official German questionnaire, is shown below the English wording. There is no language toggle.
6. **`npm run check-links`:**
   - A 2xx reply, or a redirect that stays on the same site, counts as OK.
   - A redirect to another site, a 404/410, or a network failure counts as failed.
   - 401/403/429, which usually means the site blocks scripts, is reported as "could not check automatically" for a manual check.
   - With `--write`, it updates the verified date only for links that came back OK. Links that could not be checked keep their old date, which is set by hand after a manual check.
7. **"Plan my own survey"** sets the defaults only (95%, ±5%, p = 0.5, no population size) and opens Sample size.
