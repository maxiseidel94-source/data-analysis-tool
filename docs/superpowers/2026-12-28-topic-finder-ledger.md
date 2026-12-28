# SDD ledger — plan: docs/superpowers/plans/2026-12-28-topic-finder.md
Branch: topic-finder (from main 2615993). Spec: docs/superpowers/specs/2026-12-28-topic-finder-design.md (reachable).
User: "go ahead and build it the checked way" → subagent-driven, plan review waived by explicit build instruction.

## Pre-flight scan
| Pair / task | Shared | Finding |
|---|---|---|
| T1↔T2 | verified.js, CATALOGUE | T1 creates VERIFIED module, T2 rewrites it via renderVerified — consistent |
| T1↔T3-5 | topic shape, area files | content tasks fill files T1 created — consistent |
| T2↔T3-5 | check-links --write | consistent |
| T1↔T6 | cardBlocks, search, getTopic | screen needs <a> links but cardBlocks is report-format text → Ruling A |
| T6↔T7 | topicBanner in src/ui/topics.js | T7 adds export to T6 file — consistent |
| T6↔existing e2e | start step | allowed change only: navigate to plan — consistent with Global Constraints |
| T1 self | tests vs code | fixture opts override counts — consistent |
| T2 self | "registrable site" | needs public-suffix logic → Ruling B |
| T3/T4/T5 self | per-area validation | consistent; T5 adds full test |
| T6 self | "forget remembered sample inputs" | depends on dom.js remember use; implementer checks — ok |
| T7 self | e2e + README | consistent |
Ruling A: Topic step renders its own card DOM (real <a>, lang="de") from the topic object; cardBlocks is used for export/report only — same content, two renderings — cost if wrong: minor duplication.
Ruling B: "same site" = last two hostname labels equal (destatis.de, europa.eu, gesis.org) — no public-suffix list needed for this catalogue — cost if wrong: a *.co.uk-style cross-site redirect counted OK.
Task 1: dispatched (BASE 64cb7de, implementer sonnet)
Task 1 implementer: DONE (690efe5). Disclosed: validateCatalogue today opt; cardBlocks 3rd arg cat; heading-less notes block; multi-word search = all words. Reviewer dispatched (sonnet).
Task 1: complete (commits 64cb7de..690efe5, review clean)
Task 1: minor (deferred): breakage-loop test checks id not field; missing-id topics also flagged duplicate; notes block has no heading → empty <h3> (carry to Task 7: give it heading "Notes"); multi-word search = AND (accepted).
Task 2: dispatched (BASE 690efe5)
Task 2 implementer: DONE (0ffa4c9). Concern: fetch path not exercised (empty catalogue) → Task 3 exercises it.
Task 2: complete (commits 690efe5..0ffa4c9, review clean)
Task 2: minor (deferred): cross-site redirect ending 401/403/429 → CHECK BY HAND instead of FAILED (harmless: manual never auto-dates); FAILED line lacks error reason; test gaps (5xx≠500, missing finalUrl, invalid URL). Fetch path to be exercised in Task 3.
Task 3: dispatched (BASE 0ffa4c9, implementer opus — content accuracy)
Task 3 implementer: DONE_WITH_CONCERNS (e1b1bf8). health 8 (6 std), work 7 (4 std). check-links 27/27 OK.
Ruling: Eurostat Data Browser/GENESIS/ess.sikt.no return 200 for any code → content tasks must confirm codes via API/catalogue; carried into T4/T5 dispatch — cost: none.
Ruling: World Bank sources dropped (403 to scripts); no UA spoofing — cost: fewer international sources.
Ruling: evidence files are git-ignored → copy all evidence into docs/superpowers/topic-finder-evidence/ and commit at finish so the user can audit wording — cost: none.
Ruling: item = questionnaire number (e.g. C7) accepted; card label stays "item" — cost: cosmetic.
Task 3: complete (commits 0ffa4c9..e1b1bf8, review clean; reviewer re-fetched all 10 items: match)
Task 3: minor (deferred): physical-activity & working-hours scale holds interviewer instruction → use "Answer: a number (<unit>)" convention (fix in final wave); ESS5 "28 countries" vs possibly 27 unresolved (fix in final wave: verify or drop count); WHO access 'free' not stated on page.
Ruling: numeric write-in items use scale "Answer: a number (<unit, range>)" — not a copy of the questionnaire, labelled as answer format — carried to T4/T5 — cost: cosmetic.
Task 4: dispatched (BASE e1b1bf8, implementer opus)
Task 4 implementer: DONE (5a7d1c3). edu 8, env 8, housing 9 (10 std, 15 null). check-links 70 ok. Running total 40 → T5 must keep total ≤60 (≤20 more).
Task 4: complete (commits e1b1bf8..5a7d1c3, review clean; reviewer re-fetched all 10 items: match)
Task 4: minor (deferred): 2 UBA URLs redirect same-site to shorter paths (update to final URL in final wave); note "Round 10 also asked B31" unverified (verify or drop in final wave).
Task 5: dispatched (BASE 5a7d1c3, implementer opus)
Task 5 implementer: DONE_WITH_CONCERNS (6381b87). society 8, population 8 → total 56. 91/91 links ok. First wordingDe (German ESS11 PDF on ESS ERIC blob storage).
Ruling: add optional `standardQuestion.documentDe` (https, in VERIFIED, checked by check-links, shown on card as "German questionnaire") and fill it for wordingDe items — folded into Task 6 — German source must be traceable on the card like the English one — cost: small schema change.
Task 5: complete (commits 5a7d1c3..6381b87, review clean; all 10 EN + 10 DE wordings re-verified)
Task 5: minor (deferred): German PDF "official" rests on ESS ERIC host + contents (note in README); ESS portal "31 countries" claim unconfirmable (JS page).
Task 6: dispatched (BASE 6381b87, implementer sonnet) incl. documentDe ruling
Task 6 implementer: DONE (8c0b1eb, 1c52189). 148 unit, e2e 19/19, links 92 ok. Topic not numbered in nav. German search terms (e.g. "Gesundheit") find nothing except German wordings — limitation to tell user.
Task 6: complete (commits 6381b87..1c52189, review clean). ⚠️ German PDF officialness: resolved — Task 5 reviewer fetched it, title page "Deutsche Teilstudie des ESS, Welle 11", all 10 wordingDe matched.
Task 6: minor → carried into Task 7: search hint "Wohnen" (use English examples); card appearing not announced (focus card heading or aria-live); "Topic in use" label vs brief (accepted). minor (deferred): a test that passed before implementation.
Task 7: dispatched (BASE 1c52189, implementer sonnet)
Task 7 implementer: DONE (7a35db1). unit 148, e2e 24/24, verify 16/16. Banner absent on Analyse empty-data panel.
Task 7: complete (commits 1c52189..7a35db1, review clean)
Task 7: minor (deferred): no banner on Analyse empty-data panel; focus test checks inside card not heading; README double space.
Final review: With fixes (0 Critical, 2 Important). Fix wave dispatched (FIX_BASE 7a35db1).
Ruling: Eurostat links checked via API URL derived from the Data Browser code (404 on bad code); ess.sikt.no links classed "check by hand" (JS app, unverifiable by script) — keeps "Last checked" honest — cost: ESS links need manual re-dating on future runs.
Ruling: evidence files committed to docs/superpowers/topic-finder-evidence/ in the fix wave so the user can audit wordings — cost: none.
Fix wave: DONE (240778a..674cf04). unit 152, e2e 24/24, verify 16/16, links 88 ok + 4 manual (ess.sikt.no). Scoped re-review dispatched.
Final re-review: clean (10/10 addressed). Minor: status element swaps id topic-none/topic-status.
