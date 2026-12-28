# Task 5 evidence: society & opinions, population & demographics

Fetched on 2026-12-28 with `curl -sL` and read with `pdftotext -layout`. Passages below are raw `pdftotext -layout` output (trailing spaces and blank lines removed).

Documents:
- **ESS11** = https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf (ESS Round 11 Source Questionnaire, same document as Tasks 3–4). Used as `document` for all 10 items.
- **ESS11-DE** = https://stessrelpubprodwe.blob.core.windows.net/data/round11/fieldwork/germany/ESS11_questionnaires_DE.pdf — the official German national questionnaire of ESS Round 11 ("„Zusammen|Leben heute“ — Deutsche Teilstudie des European Social Survey (ESS) — Welle 11 — 2023"; PDF title "ESS11_DE_questionnaire", created 2024-02-28). Hosted on the ESS ERIC's own release storage (the same blob store serves the ESS11 country documentation report, https://stessrelpubprodwe.blob.core.windows.net/data/round11/survey/ESS11_country_documentation_report_e02.pdf). Text extraction was clean (umlauts, ß, quotes all intact), so `wordingDe` is set for all 10 ESS items.
- **ESS10** = https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS-Round-10-Source-Questionnaire_FINAL_A.pdf. Not used as a `document`; fetched only to confirm that the ESS10 data file (second source for the society topics) contains the same core questions. Exact phrase grep, 1 hit each: "most people can be trusted", "interested would you say you are in politics", "parliament?", "Did you vote in the last", "satisfied are you with your", "the way democracy", "economy that people come", "how happy would you say", "Were you born in", "Including yourself, how many people".

ALLBUS (GESIS): tried first for German wording. search.gesis.org/research_data/ZA8830 and www.gesis.org/allbus/download/ return a Cloudflare "Attention Required" page to curl and HTTP 403 to WebFetch, so no ALLBUS questionnaire could be fetched; not used. A Swiss FORS ESS11 PDF (forscenter.ch) was also found but not used (Swiss version, multi-column layout, Swiss spelling "äusserst").

How I copied (same rules as Tasks 3–4):
- Left out: question numbers, "CARD nn" / "STILL CARD nn" / "LISTE nn" / "WEITER LISTE nn" labels, "READ OUT…" / "BITTE VORLESEN...", "INTERVIEWER…" lines, routing ("ASK B14", "GO TO", "WEITER MIT"), "TYPE IN NUMBER:" / "BITTE ANZAHL EINTRAGEN:", footnote numbers stuck to words (`careful2`, `national7`, `extremely13`, `democracy15`), answer codes, (Refusal)/(Don’t know) and (Antwort verweigert)/(Weiß nicht).
- Kept spoken references to the card ("Using this card", "Please use this card", "Still use this card", "Bitte benutzen Sie jetzt Liste 2.", "Bitte antworten Sie anhand von Liste 11." …), as in Tasks 3–4.
- Kept characters as printed: curly apostrophe ’ in `don’t`, `can’t`, `[country]’s`; en dash – in B1 and F1; `…` (U+2026) in the English; ASCII `...` and ASCII ` - ` in the German (checked with `od -c`).
- 0–10 scales: `0 <left end label> … 10 <right end label>` as printed above the 00…10 codes.
- B1: answers are read out as one sentence, so `scale` is that sentence joined with spaces (like C7 in Task 3).
- B6 is the first row of a grid: `wording` = grid stem (without READ OUT / BITTE VORLESEN) + one space + the row text; `scale` = the column end labels.
- F1 is a number write-in, so per the controller ruling `scale` = `Answer: a number (people)`.
- Script check: every `wording` and `wordingDe` was found verbatim in the whitespace-normalised PDF text (footnote digits after words removed), except B6, whose grid row is split by the code columns; for B6 the stem and the row parts were each found and the row checked by hand (passages below).

## Items (topic id → item)

| topic id | item | wordingDe |
|---|---|---|
| life-satisfaction | B27 | yes |
| happiness | C1 | yes |
| trust-in-people | A4 | yes |
| trust-in-parliament | B6 | yes |
| interest-in-politics | B1 | yes |
| voting-in-elections | B13 | yes |
| satisfaction-with-democracy | B30 | yes |
| immigration-and-economy | B43 | yes |
| household-size | F1 | yes |
| born-abroad | C21 | yes |

Notes on German differences (copied as printed, not adjusted): B13-DE adds "Wie ist das bei Ihnen?" and names the "Bundestagswahl im September 2021"; B43-DE says "Zuwanderer" for "people … from other countries"; F1-DE has two sentences.

## Passages

### A4 EN (ESS11 lines 183-196)
```
A4   CARD 2 Using this card, generally speaking, would you say that most
     people can be trusted, or that you can’t be too careful2 in dealing with people?
     Please tell me on a score of 0 to 10, where 0 means you can’t be
     too careful and 10 means that most people can be trusted.
You                                                                                       Most
can’t be                                                                               people
too                                                                                     can be                (Don’t
careful                                                                                trusted    (Refusal)   know)
 00        01       02        03        04       05       06        07     08    09       10         77        88
```

### A4 DE (ESS11-DE lines 109-120)
```
 A4   LISTE 2 Bitte benutzen Sie jetzt Liste 2. Ganz allgemein gesprochen: Glauben Sie, dass man den
      meisten Menschen vertrauen kann, oder dass man im Umgang mit anderen Menschen nicht vorsichtig
      genug sein kann?
      Bitte sagen Sie es mir anhand dieser Skala von 0 bis 10. 0 bedeutet, dass man nicht vorsichtig genug
      sein kann, und 10 bedeutet, dass man den meisten Menschen vertrauen kann.
 Man kann                                                          Den             (Antwort      (Weiß
 nicht                                                             meisten        verweigert)    nicht)
 vorsichtig                                                        Menschen
 genug                                                             kann man
 sein                                                              vertrauen
```

### B1 EN (ESS11 lines 246-254)
```
B1    How interested would you say you are in politics –
      are you… READ OUT…
                                                   very interested, 1
                                                   quite interested, 2
                                                  hardly interested, 3
                                           or, not at all interested? 4
```

### B1 DE (ESS11-DE lines 167-174)
```
 B1     Wie sehr interessieren Sie sich für Politik? Sind Sie... BITTE VORLESEN...
                                                    sehr interessiert, 1
                                                ziemlich interessiert, 2
                                                  wenig interessiert, 3
                                   oder überhaupt nicht interessiert? 4
```

### B6 EN (grid stem + row) (ESS11 lines 331-345)
```
                                                                 7
CARD 9 Using this card, please tell me on a score of 0-10 how much you
personally trust each of the institutions I read out. 0 means you do not trust
an institution at all, and 10 means you have complete trust. Firstly… READ OUT…
[Display before items B7-B12: STILL CARD 9 (IF NECESSARY: How much do you trust…) READ OUT…]
                               No trust                                                        Complete (Refu- (Don’t
                               at all                                                             trust sal) know)
B6        …[country]’s            00      01    02      03     04      05     06   07     08   09    10    77    88
          parliament?
```

### B6 DE (grid stem + row) (ESS11-DE lines 251-262)
```
LISTE 9 Bitte benutzen Sie Liste 9 und sagen Sie mir zu jeder öffentlichen Einrichtung oder Personengruppe,
die ich Ihnen nenne, wie sehr Sie persönlich jeder einzelnen davon vertrauen. Verwenden Sie dazu diese
Skala von 0 bis 10. 0 bedeutet, dass Sie dieser Einrichtung oder Personengruppe überhaupt nicht vertrauen,
und 10 bedeutet, dass Sie ihr voll und ganz vertrauen. Wie ist das mit... BITTE VORLESEN...
                          Vertraue                                                  Vertraue (Antwort (Weiß
                          überhaupt                                                 voll undverweigert) nicht)
                          nicht                                                        ganz
B6      ...dem              00    01    02    03     04     05    06     07    08     09    10     77    88
        Bundestag?
```

### B13 EN (ESS11 lines 365-375)
```
B13     Some people don’t vote nowadays for one reason or another.
        Did you vote in the last [country] national7 election in [month/year]?
                                                                            Yes    1    ASK B14
                                                                            No     2
                                                          Not eligible to vote     3    GO TO B15
                                                                    (Refusal)      7
                                                                 (Don’t know)      8
```

### B13 DE (ESS11-DE lines 285-298)
```
 B13    Manche Menschen gehen heutzutage aus verschiedenen Gründen nicht zur Wahl.
        Wie ist das bei Ihnen? Haben Sie bei der letzten Bundestagswahl im September 2021 gewählt?
INTERVIEWER: WENN DER/DIE BEFRAGTE SAGT, ER/SIE HABE ZWAR AN DER WAHL
TEILGENOMMEN, ABER DEN WAHLZETTEL UNGÜLTIG GEMACHT ODER OHNE ETWAS
ANZUKREUZEN ABGEGEBEN; BITTE „NEIN“ EINTRAGEN.
                                                                              WEITER MIT
                                                                   Ja    1
                                                                                B14a
                                                                 Nein    2
                                                Nicht wahlberechtigt     3
                                                                              WEITER MIT
                                                                                 B15
```

### B27 EN (ESS11 lines 521-531)
```
B27     CARD 11 All things considered, how satisfied are you with your
        life as a whole nowadays? Please answer using this card, where 0 means
        extremely13 dissatisfied and 10 means extremely satisfied.
Extremely                                                                           Extremely                     (Don’t
dissatisfied                                                                         satisfied     (Refusal)      know)
  00       01       02      03       04       05       06        07     08       09       10          77            88
```

### B27 DE (ESS11-DE lines 454-465)
```
B27   LISTE 11 Wie zufrieden sind Sie - alles in allem - mit Ihrem gegenwärtigen
      Leben? Bitte antworten Sie anhand von Liste 11. 0 bedeutet äußerst unzufrieden
      und 10 äußerst zufrieden.
Äußerst                                                                           (Antwort       (Weiß
unzufrieden                                                    Äußerst zufrieden verweigert)     nicht)
 00     01     02      03      04      05      06        07    08      09      10           77    88
```

### B30 EN (ESS11 lines 561-570)
```
B30     STILL CARD 11 And on the whole, how satisfied are you with the way democracy15
        works in [country]? Still use this card.
Extremely                                                                           Extremely                     (Don’t
dissatisfied                                                                         satisfied     (Refusal)      know)
  00       01       02      03       04       05       06        07     08       09       10          77            88
```

### B30 DE (ESS11-DE lines 496-505)
```
B30   WEITER LISTE 11 Und wie zufrieden sind Sie - alles in allem - mit der Art und
      Weise, wie die Demokratie in Deutschland funktioniert? Bitte sagen Sie es mir
      noch einmal anhand von Liste 11.
Äußerst                                                                           (Antwort       (Weiß
unzufrieden                                                    Äußerst zufrieden verweigert)     nicht)
 00     01     02      03      04      05      06        07    08      09      10           77    88
```

### B43 EN (ESS11 lines 771-781)
```
                                                                16
B43    CARD 17 Would you say it is generally bad or good for
       [country]’s economy that people come to live here from
       other countries? Please use this card.
Bad for the                                                           Good for the                 (Don’t
economy                                                                 economy        (Refusal)   know)
 00      01     02      03      04      05      06      07      08     09       10        77        88
```

### B43 DE (ESS11-DE lines 683-689)
```
B43    LISTE 17 Was würden Sie sagen, ist es im Allgemeinen gut oder schlecht für die
       deutsche Wirtschaft, dass Zuwanderer hierher kommen? Bitte benutzen Sie Liste 17.
Schlecht für die                                                   Gut für die (Antwort       (Weiß
Wirtschaft                                                         Wirtschaft verweigert)     nicht)
```

### C1 EN (ESS11 lines 818-826)
```
C1       CARD 20 Taking all things together, how happy would you say
         you are? Please use this card.
Extremely                                                                            Extremely               (Don’t
unhappy                                                                                  happy   (Refusal)   know)
  00       01        02       03       04        05         06     07       08      09     10       77        88
```

### C1 DE (ESS11-DE lines 726-733)
```
C1     LISTE 20 Alles in allem betrachtet, was würden Sie sagen, wie glücklich sind Sie?
       Bitte sagen Sie es mir anhand von Liste 20.
Äußerst                                                                     Äußerst     (Antwort      (Weiß
unglücklich                                                                glücklich   verweigert)    nicht)
  00     01     02     03     04      05      06       07      08     09      10        77           88
```

### C21 EN (ESS11 lines 1154-1161)
```
C21   Were you born in [country]?
                                                              Yes 1      GO TO C24
                                                               No 2      ASK C22
                                                         (Refusal) 7
                                                                         GO TO C24
                                                      (Don’t know) 8
```

### C21 DE (ESS11-DE lines 1048-1058)
```
 C21   Sind Sie in Deutschland geboren?
INTERVIEWER: GEMEINT IST DAS GEBIET DES HEUTIGEN DEUTSCHLANDS SEIT DER
WIEDERVERINIGUNG 1990 UND GEBIETE, DIE ZUM ZEITPUNKT DER GEBURT DER/DES BEFRAGTEN
ZUM STAATSGEBIET DEUTSCHLANDS GEHÖRTEN.
                                                               Ja 1       WEITER MIT C24
                                                             Nein 2       WEITER MIT C22
                                               (Antwort verweigert) 7
                                                                          WEITER MIT C24
                                                      (Weiß nicht) 8
```

### F1 EN (ESS11 lines 2765-2771)
```
F1    Including yourself, how many people – including children – live here
      regularly as members of this household?
                                   TYPE IN NUMBER:
                                                     (Refusal)     77
                                                  (Don’t know)     88
```

### F1 DE (ESS11-DE lines 2511-2518)
```
F1     Wie viele Personen leben ständig in diesem Haushalt, Sie selbst eingeschlossen?
       Denken Sie dabei bitte auch an alle im Haushalt lebenden Kinder.
INTERVIEWER: FALLS ALLEINLEBEND 1 EINTRAGEN
                               BITTE ANZAHL EINTRAGEN:
                                          (Antwort verweigert) 77
                                                 (Weiß nicht) 88
```

## Topics with `standardQuestion: null` (official statistics)

| topic id | reason |
|---|---|
| fertility-rate | Births per woman is computed from birth registers, not asked in a survey. |
| population-ageing | Age structure comes from population registers/census, not a survey question. |
| migration-flows | Arrivals and departures come from registration statistics. |
| births-and-deaths | Births and deaths come from civil registration. |
| leaving-parental-home | Eurostat publishes an estimated average age; there is no single standard question to quote. |
| marriage-and-divorce | Marriages and divorces come from civil and court registration. |

## Eurostat codes — confirmed via the statistics API

`https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/<CODE>?lastTimePeriod=1&format=JSON` returned a dataset (no error JSON) for every code. Title = `label` from that JSON; years = OBS_PERIOD_OVERALL_OLDEST / _LATEST annotations from `https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/dataflow/ESTAT/<CODE>`.

| code | title (from API) | years | topic |
|---|---|---|---|
| ilc_pw01 | Overall life satisfaction by sex, age and educational attainment | 2013–2025 (DE has 2013, 2018, 2022–2025) | life-satisfaction |
| ilc_pw03 | Trust in others by sex, age and educational attainment | 2013–2025 (DE has 2013, 2018, 2023–2025) | trust-in-people |
| ilc_lvph01 | Average household size | 2003–2025 | household-size |
| migr_pop3ctb | Population on 1 January by age group, sex and country of birth | 1998–2025 | born-abroad |
| migr_imm1ctz | Immigration by age group, sex and citizenship | 1998–2024 | migration-flows |
| demo_find | Fertility indicators (includes "Total fertility rate") | 1960–2024 | fertility-rate |
| demo_pjanind | Population structure indicators at national level (includes median age, share aged 65+, old-age dependency ratios) | 1960–2025 | population-ageing |
| demo_gind | Population change - Demographic balance and crude rates at national level | 1960–2026 | births-and-deaths |
| yth_demo_030 | Estimated average age of young persons leaving the parental household | 2000–2025 | leaving-parental-home |
| ilc_lvps08 | Persons living with their parents or contributing/benefiting from the household income (population aged 18 to 34 years) | 2003–2025 | leaving-parental-home |
| demo_nind | Marriage indicators | 1960–2024 | marriage-and-divorce |
| demo_ndivind | Divorce indicators | 1960–2024 | marriage-and-divorce |

## Other sources — confirmed by reading the page

| url | page title / what it shows | coverage used |
|---|---|---|
| destatis …/Households-Families/Tables/households.html | "Households, by type of household" (one- to five-plus-person households) | rows April 1991 … 2025 |
| destatis …/Migration-Integration/Tables/immigration-by-sex.html | "Population in private households by immigration history" | rows 2005, 2009, 2013, 2017–2025 |
| destatis …/Births/Tables/birth-rate.html | "Total period fertility rate" (Germany, Western, Eastern) | rows 2021–2025 |
| destatis …/Current-Population/Tables/liste-agegroups-basis-2022.html | "Population by age groups (from 2011)" | 2011–2025 |
| destatis …/Migration/Tables/migration-year-01.html | "Migration between Germany and foreign countries, 1950 to 2025" | 1950–2025 |
| destatis …/Births/Tables/birth-deaths.html | "Population movement" — births and deaths | columns 2021–2025 |
| destatis …/Marriages-Divorces-Life-Partnerships/Tables/lrbev06.html | "Marriages, divorces (time series)" | rows 1950–2023 |
| bundeswahlleiterin.de …/2025/ergebnisse/bund-99.html | "Results Germany - The Federal Returning Officer": persons entitled to vote 60,510,631; voters 49,928,653 (82.5 %, +6.2 on 2021) | federal election 2025 |
| idea.int/data-tools/data/voter-turnout-database | "Voter Turnout Database | International IDEA": "… voter turnout statistics from presidential and parliamentary elections since 1945", export/download offered | worldwide, since 1945 |

No GENESIS codes are used in this task.
