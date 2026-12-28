# Task 4 evidence: education, environment & energy, housing & living

Fetched on 2026-12-28 with `curl -sL` and read with `pdftotext -layout`. The passages below are raw `pdftotext -layout` output (trailing spaces and blank lines removed).

Documents:
- **ESS11** = https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf (ESS Round 11 Source Questionnaire, "Round 11 2023"). Show cards: https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Showcards_FINAL_Alert%2002.pdf
- **ESS8** = https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf (ESS Round 8 Source Questionnaire, "Round 8 2016/2017", document date 08.08.2016). Show cards: https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_showcards.pdf
- **ESS10** = https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS-Round-10-Source-Questionnaire_FINAL_A.pdf ("Round 10 2020/2021"). Not used as a `document`; only fetched to confirm that the ESS10 data file contains the same items (B31, C6, C30, C32, F14, F16 — grep hits at ESS10 lines 616, 948, 1313, 1345, 2374, 2448), so the ESS10 data file is a fair second source for those topics.
- All three URLs were linked from https://www.europeansocialsurvey.org/methodology/ess-methodology/source-questionnaire.

How I copied (same rules as Task 3):
- Left out: question numbers, "CARD nn" / "STILL CARD nn", "READ OUT…", "READ OUT EACH STATEMENT AND CODE IN GRID", "INTERVIEWER…" lines, "CODE ALL THAT APPLY", "TYPE IN:", footnote reference numbers stuck to words (`education16` → `education`, `area28` → `area`, `use67` → `use`), answer codes and the (Refusal)/(Don't know) codes.
- Kept everything else character for character: `[country]`, en dashes in C6 (`–`), the three ASCII dots in C6's `...very safe,`, the `…` after "you feel", the curly apostrophe in `(I don’t think climate change is happening)`.
- Answer labels printed one per line are joined with " · ". Unprompted codes printed in parentheses that are real answers in the data (C30 "(I don’t think climate change is happening)", D2 "(Cannot reduce energy use)", F14a "(None of these)") are kept at the end, in their parentheses. C6 is read out as one sentence, so the scale is that sentence. B31 uses "0 Extremely bad … 10 Extremely good" (end labels as printed, numbers from the show card).
- F16 is a number write-in ("TYPE IN:"), so per the controller ruling `scale` = `Answer: a number (years)`.
- D30 is one row of a grid: `wording` = grid stem + the row text, joined by one space; `scale` = the column header labels, which are identical to ESS8 show card CARD 44.
- F14a: the questionnaire prints only letters (footnote 114: "The actual problems with the accommodation should not appear in the questionnaire given to interviewers"), so the answer labels come from show card CARD 72.
- Show-card "Question(s): …" footer lines in the extracted text sit one card below (e.g. CARD 71 is followed by "Question(s): F14a" though F14 uses CARD 71). The card number to use is the one the questionnaire prints at each question (B31 → CARD 12, C30 → CARD 27, C32 → CARD 29, F14 → CARD 71, F14a → CARD 72, D2 → CARD 33, D12 → CARD 36, D30 → CARD 44); the labels on those cards match the questionnaire.
- `wordingDe` is not set anywhere (no clean official German questionnaire extracted; same reason as Task 3).
- A script check: every wording was found verbatim in the normalised PDF text (footnote digits removed, whitespace collapsed), except the D30 item row and B31's "Extremely good", which are split by the grid / two-column layout; I checked those two by hand in the passages below.

## Items (topic id → document → item)

| topic id | document | item |
|---|---|---|
| years-of-education | ESS11 | F16 |
| education-system-rating | ESS11 | B31 (show card CARD 12) |
| climate-change-worry | ESS11 | C32 (CARD 29) |
| climate-change-causes | ESS11 | C30 (CARD 27) |
| energy-saving-at-home | ESS8 | D2 (CARD 33) |
| energy-price-worry | ESS8 | D12 (CARD 36) |
| fossil-fuel-tax-support | ESS8 | D30 (CARD 44) |
| city-or-countryside | ESS11 | F14 (CARD 71) |
| housing-problems | ESS11 | F14a (CARD 72) |
| neighbourhood-safety | ESS11 | C6 |

Passages:

```
### B31 (ESS11 lines 582-590)
B31      CARD 12 Now, using this card, please say what you think overall about the state
         of education16 in [country] nowadays?
Extremely                                                                              Extremely                   (Don’t
bad                                                                                         good       (Refusal)   know)
  00       01       02        03       04       05       06         07      08       09       10          77        88

### B31 footnote 16 (ESS11 lines 608-610)
16 The ‘state of education’ (see ‘state of health services’ in B32, too) covers issues of quality, access and
  effectiveness/efficiency.

### C6 (ESS11 lines 896-905)
C6       How safe do you – or would you – feel walking alone
         in the area28 you live after dark? Do – or would – you feel… READ OUT…
                                                                 ...very safe,   1
                                                                        safe,    2
                                                                     unsafe,     3
                                                          or, very unsafe?       4
                                                                 (Refusal)       7
                                                              (Don’t know)       8

### C6 footnote 28 (ESS11 lines 912-912)
28 Respondent’s local area or neighbourhood.

### C30 (ESS11 lines 1260-1276)
C30      CARD 27 Do you think that climate change is caused by natural processes,
         human activity, or both?
                                           Entirely by natural processes          01
                                            Mainly by natural processes           02
                About equally by natural processes and human activity             03 ASK C31
                                                 Mainly by human activity         04
                                              Entirely by human activity          05
                            (I don’t think climate change is happening)           55 GO TO INTRODUCTION
                                                                                     BEFORE C43
                                                                      (Refusal)   77
                                                                                     ASK C31
                                                             (Don’t know)         88

### routing before C31 (applies to C31 and C32) (ESS11 lines 1278-1278)
ASK IF NOT CODE 55 AT C30 (IF C30 = 01, 02, 03, 04, 05, 77, 88)

### C32 (ESS11 lines 1292-1303)
C32      CARD 29 How worried are you about climate change?
                                       Not at all worried    1
                                       Not very worried      2
                                   Somewhat worried          3
                                           Very worried      4
                                    Extremely worried        5
                                              (Refusal)      7
                                           (Don’t know)      8

### F14 (ESS11 lines 2977-2988)
F14  CARD 71 Which phrase on this card best describes the
     area where you live?
                                                                   A big city   1
                                   The suburbs or outskirts of a big city       2
                                                   A town or a small city       3
                                                         A country village      4
                                      A farm or home in the countryside         5
                                                                   (Refusal)    7
                                                               (Don’t know)     8

### F14a (ESS11 lines 2992-3010)
**F14a112113    CARD 72114 Do any of the problems listed on this card apply to your
                accommodation? Just tell me which letters apply to you.
                INTERVIEWER PROBE: Which others?
                INTERVIEWER NOTE: If respondent has more than one home, they should think
                about the accommodation where they spend most of their time.
                CODE ALL THAT APPLY
                                                                                        Z       01
                                                                                        F       02
                                                                                        T       03
                                                                                        K       04
                                                                                        H       05
                                                                                        Y       06
                                                                                        Q       07
                                                                                        E       08
                                                                    (None of these)     -       55

### F14a footnotes 112-114 (ESS11 lines 3013-3024)
112 F14a is part of the Round 11 rotating module on Health.
113 NEW QUESTION: F14a from the ESS7 Source Questionnaire has been amended to ask what specific housing
problems the respondent experiences. Two new answer categories have been added (‘Noise’ and ‘Presence of insects or
rodents (for example, mice)’) and one has been revised for clarity (‘Neither bath nor shower’, which was previously ‘Lack
of bath and shower’ in Round 7).
114 The actual problems with the accommodation should not appear in the questionnaire given to interviewers.
Interviewers should only see the letters and corresponding numeric code.

### F16 (ESS11 lines 3083-3091)
 F16   About how many years of education have you completed, whether full-time or
      part-time? Please report these in full-time equivalents and include compulsory
      years of schooling.
         INTERVIEWER: round answer up or down to the nearest whole year.
                                                                  TYPE IN:
                                                                  (Refusal)       77
                                                               (Don’t know)       88

### CARD 12 (ESS11-showcards lines 223-232)
                                CARD 12
Extremely                                             Extremely
bad                                                        good
  0      1       2      3   4      5      6   7   8   9    10

### CARD 27 (ESS11-showcards lines 474-486)
                          CARD 27
            Entirely by natural processes
            Mainly by natural processes
            About equally by natural processes and human
            activity
            Mainly by human activity
            Entirely by human activity

### CARD 29 (ESS11-showcards lines 506-519)
                        CARD 29
                   Not at all worried
                   Not very worried
                   Somewhat worried
                   Very worried
                   Extremely worried

### CARD 71 (ESS11-showcards lines 1302-1314)
                           CARD 71
            A big city
            The suburbs or outskirts of a big city
            A town or a small city
            A country village
            A farm or home in the countryside

### CARD 72 (ESS11-showcards lines 1320-1339)
                          CARD 72
    Mould or rot in windows, doors or floors   Z
    Damp walls or leaking roof                 F
    Lack of indoor flushing toilet             T
    Neither bath nor shower                    K
    Overcrowding                               H
    Extremely hot or extremely cold            Y
    Noise                                      Q
    Presence of insects or rodents (for        E
    example, mice)

### D2 (ESS8 lines 1443-1462)
D2      CARD 33 There are some things that can be done to reduce energy
        use67, such as switching off appliances that are not being used,
        walking for short journeys, or only using the heating or
        air conditioning when really needed. In your daily life, how often do
        you do things to reduce your energy use?
                                                                             Never    01
                                                                        Hardly ever   02
                                                                        Sometimes     03
                                                                              Often   04
                                                                         Very often   05
                                                                            Always    06
                                                     (Cannot reduce energy use) 55
                                                                      (Refusal) 77
                                                                   (Don’t know) 88

### D12 (with the intro read just before it) (ESS8 lines 1579-1594)
The next few questions are about energy people use at home for things such as heating, lighting,
cooking and electrical appliances.
D12     STILL CARD 36 How worried are you that energy may be too
        expensive for many people in [country]?
                                                                   Not at all worried    1
                                                                    Not very worried     2
                                                                  Somewhat worried       3
                                                                       Very worried      4
                                                                  Extremely worried      5
                                                                            (Refusal)    7

### D30 (grid stem, column header, item) (ESS8 lines 1836-1849)
CARD 44 To what extent are you in favour or against the following policies in [country] to reduce climate
change? READ OUT EACH STATEMENT AND CODE IN GRID
                                                    Neither
                                                       in
                        Strongly                    favour
                           in         Somewhat        nor     Somewhat        Strongly                 (Don’t
                         favour        in favour    against    against        against      (Refusal)   know)
D30 Increasing
    taxes on fossil          1            2           3              4             5           7            8
    fuels, such as
    oil, gas and
    coal.

### CARD 33 (ESS8-showcards lines 579-591)
                          CARD 33
                  Never
                  Hardly ever
                  Sometimes
                  Often
                  Very often

### CARD 36 (ESS8-showcards lines 648-660)
                                 CARD 36
                         Not at all worried
                         Not very worried
                         Somewhat worried
                         Very worried
                         Extremely worried

### CARD 44 (ESS8-showcards lines 778-790)
                             CARD 44
                        Strongly in favour
                        Somewhat in favour
                        Neither in favour nor against
                        Somewhat against
                        Strongly against

```

## Null standardQuestion (reasons)

- **tertiary-attainment, early-school-leavers, neet-young-people, adult-learning, low-achievers-pisa, early-childhood-education** (education), **greenhouse-gas-emissions, renewable-energy-share, waste-recycling** (environment), **house-prices** (housing): aggregate official statistics (rates, indices, tonnes), not a survey question a user would ask. Null by design.
- **housing-cost-burden, overcrowding, home-ownership, keeping-home-warm, housing-arrears** (housing): EU-SILC indicators. EU-SILC has no single source questionnaire: Eurostat defines target variables and each country writes its own national questions, so there is no one official wording to copy. Null.
- Highest qualification (ESS F15, CARD 73) was not used as a standard question: the answer list is country-specific ("[To be asked as a country-specific question(s). To be recoded into the ESS Education Detailed ISCED Coding Frame]"), so there is no single scale to copy. The topic tertiary-attainment uses official statistics instead.
- OECD PISA pages (oecd.org) returned HTTP 403 to scripts, so OECD is not a source; PISA results come via Eurostat (sdg_04_40, educ_outc_pisa).

## Eurostat codes (how confirmed)

Every code was checked in two places: (1) `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/<CODE>?lastTimePeriod=1&format=JSON` returned a dataset (no error JSON) — label and number of geo entries below; (2) the Eurostat TOC `https://ec.europa.eu/eurostat/api/dissemination/catalogue/toc/txt?lang=en` for data start/end years, used in `coverage`. A wrong code returns an error JSON (e.g. `sdg_11_50` → "ERR_NOT_FOUND_4 … not available for dissemination", which I therefore did not use). The dimension lists (age bands, units) used in notes came from the same API JSON.

| code | API label | geo entries | TOC start–end |
|---|---|---|---|
| sdg_04_20 | Persons aged 25-34 with tertiary educational attainment level | 39 | 2000–2025 |
| edat_lfse_03 | Population in private households by educational attainment level | 38 | 1992–2025 |
| edat_lfse_14 | Early leavers from education and training by labour status | 38 | 1992–2025 (age: "From 18 to 24 years") |
| edat_lfse_30 | Early leavers from education and training by degree of urbanisation | 38 | 2000–2025 |
| edat_lfse_20 | Young persons neither in employment nor in education and training by labour status (NEET rates) | 38 | 2000–2025 |
| edat_lfse_21 | Young persons neither in employment nor in education and training by educational attainment level (NEET rates) | 38 | 2000–2025 |
| trng_lfse_01 | Participation rate in education and training (last 4 weeks) | 38 | 1992–2025 |
| sdg_04_40 | Low achieving 15-year-olds in reading, mathematics and science by sex | 43 | 2000–2025 |
| educ_outc_pisa | Low achieving and top performing 15-year-olds in reading, mathematics and science by sex | 42 | 2000–2025 |
| sdg_04_31 | Participation in early childhood education by sex (children aged 3 and over) | 39 | 2013–2025 |
| educ_uoe_enrp01 | Pupils enrolled in early childhood education by sex, type of institution and intensity of participation | 41 | 2012–2025 (unit: Number) |
| nrg_d_hhq | Households energy consumption - quantities | 42 | 2010–2024 |
| nrg_pc_204 | Electricity prices for household consumers - half-yearly data | 43 | TOC 1985-S1 – 2026-S1 (coverage written as "half-yearly prices up to 2026") |
| env_ac_tax | Environmental tax revenues | 32 | 1995–2024 |
| sdg_13_10 | Domestic net greenhouse gas emissions | 32 | 1990–2025 |
| env_air_gge | Greenhouse gas emissions by source sector | 32 | 1990–2024 |
| nrg_ind_ren | Renewable energy share | 38 | 2004–2025 |
| sdg_11_60 | Recycling rate of municipal waste | 40 | 2000–2024 |
| env_wasmun | Municipal waste by waste management operations | 39 | 1995–2024 |
| ilc_lvho01 | Distribution of population by degree of urbanisation, dwelling type and income group | 43 | 2003–2025 |
| ilc_mdho01 | Total population living in a dwelling with a leaking roof, damp walls, floors or foundation, or rot in window frames or floor | 46 | 2003–2023 |
| ilc_mddw01 | Noise from neighbours or from the street | 46 | 2003–2023 |
| ilc_mddw03 | Crime, violence or vandalism in the area | 46 | 2003–2023 |
| ilc_lvho07a | Housing cost overburden rate by age, sex and poverty status | 46 | 2003–2025 |
| ilc_lvho05a | Overcrowding rate by age, sex and poverty status - total population | 46 | 2003–2025 |
| ilc_lvho02 | Distribution of population by tenure status, type of household and income group | 46 | 2003–2025 |
| ilc_mdes01 | Inability to keep home adequately warm | 46 | 2003–2025 |
| sdg_07_60 | Population unable to keep home adequately warm by poverty status | 43 | 2003–2025 |
| ilc_mdes06 | Arrears on mortgage or rent payments | 46 | 2003–2025 |
| ilc_mdes07 | Arrears on utility bills | 46 | 2003–2025 |
| prc_hpi_a | House price index - annual data | 38 | 2005–2025 |

No GENESIS table codes are used in this task.

## Other sources (how confirmed)

- **ESS data files** (ess.sikt.no is a JS app that returns 200 for any path, so confirmed via the Norwegian DCAT catalogue, `https://data.norge.no/api/datasets/<id>`, field `landingPage`):
  - ESS11 `242aaa39-3bbb-40f5-98bf-bfb1ce53d8ef` — same as Task 3 ("ESS11 - integrated file, edition 4.3").
  - ESS10 `f37d014a-6958-42d4-b03b-17c29e481d3d` — record 08ceb9c9-e575-3b40-ba76-171bc36497a1, title "ESS10 - integrated file, edition 3.3", landingPage https://ess.sikt.no/en/datafile/f37d014a-6958-42d4-b03b-17c29e481d3d/, temporal 2020-09-18 to 2022-09-03, 31 spatial entries. I wrote "European countries, fieldwork 2020–2022" without a count, because I am not sure the 31 spatial entries equal the countries in this file (Round 10 also has a separate self-completion file).
  - ESS8 `ffc43f48-e15a-4a1c-8813-47eda377c355` — record 0c384642-1bc7-3fc3-b5bc-a243c3752fc0, title "ESS8 - integrated file, edition 2.3", landingPage https://ess.sikt.no/en/datafile/ffc43f48-e15a-4a1c-8813-47eda377c355/, temporal 2016-08-22 to 2017-12-28, 23 spatial entries (AUT BEL CHE CZE DEU ESP EST FIN FRA GBR HUN IRL ISL ISR ITA LTU NLD NOR POL PRT RUS SVN SWE) → "23 countries, fieldwork 2016–2017".
  - Access "registration": as in Task 3 (ESS FAQ: free for non-commercial use after registration).
- **Destatis tables** (HTML read with a script; title and table text checked):
  - educational-attainment-population-germany.html — "Educational attainment of the population in Germany", microcensus, persons aged 15 and older, columns 2011–2019.
  - cvts-participation.html — "Continuing education and training": "Participation ratios in enterprises with courses 2020 by economic sector (NACE) and size class".
  - eurostat-share-housing-costs-mz-silc.html — "Share of housing costs and housing costs overburden", 2020–2025, "overburdened by housing costs (i. e. more than 40% of the disposable household income is spent on housing costs)"; footnote on the 2020 break in the time series.
  - average-living-floor-space-per-person-germany.html — "Living floor space of households", additional microcensus survey 2018.
  - households-in-owner-occupied-property-germany.html — "Type of use of the housing unit by households": households in owner-occupied property or rented dwellings, 2018.
  - eurostat-burding-housing-rent-debtsmz-silc.html — "Economic burden due to arrears of payment", 2020–2025, arrears on mortgage or rent and on utility bills.
  - House-price-index-building-land.html — "Residential property price indices", quarterly, 2025=100, quarters from 2021 I to 2026 III shown.
- **Umweltbundesamt**:
  - en/data/environmental-indicators/indicator-greenhouse-gas-emissions — "Indicator: Greenhouse gas emissions", "Figure as Excel with data", "Greenhouse gas emissions in Germany declined by 48.2 % between 1990 and 2025".
  - en/data/environmental-indicators/indicator-renewable-energy — "Indicator: Share of renewables in gross final energy consumption", "Figure as Excel with data".
