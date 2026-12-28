# Task 3 evidence: health and work & income

Fetched on 2026-12-28 with `curl -sL` and read with `pdftotext -layout`. The passages below are raw `pdftotext -layout` output (trailing spaces and blank lines removed).

Documents:
- **ESS11** = https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf (ESS Round 11 Source Questionnaire, 102 pages). Showcards cross-checked in https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Showcards_FINAL_Alert%2002.pdf (CARD 35, 36, 45 and 81 labels are the same as in the questionnaire).
- **ESS5** = https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS5_source_main_questionnaire.pdf (ESS Round 5 Source Questionnaire, 84 pages; showcard CARD 86 in ESS5_source_showcards.pdf: "Extremely dissatisfied … Extremely satisfied", 0–10).

How I copied (the same for every item):
- I left out what the respondent doesn't hear or isn't part of the question text: question numbers, "CARD nn" / "STILL CARD nn", "READ OUT…", "INTERVIEWER:" and "PROGRAMMING NOTE:" lines, footnote reference numbers stuck to words (e.g. `health29` → `health`, `hampered30` → `hampered`, `quickly59` → `quickly`, `cider61` → `cider`, `feel127` → `feel`), answer codes and the (Refusal)/(Don't know) codes.
- I kept everything else character for character, including `[MONTH, YEAR]`, `{do/did}`, the probe "IF YES, is that a lot or to some extent?" in C8, and the curly apostrophes (`household’s`, `don’t`).
- Answer labels: answer options printed one per line are joined with " · ". C7 is read out as one sentence, so the scale is given as that sentence. G53 uses "0 Extremely dissatisfied … 10 Extremely satisfied", which joins the end labels as printed.
- Item codes are the questionnaire question numbers. D5 is printed `D560` because footnote 60 ("AMENDED ESS7 QUESTION…") is attached to it.
- `wordingDe` is not set anywhere. The German-language ESS11 document I found is the Swiss FORS questionnaire (forscenter.ch, four languages side by side). Its four-column layout breaks up the German text when it is extracted, and the German phrasing follows the Swiss version. I couldn't reproduce a German wording character for character with confidence, so I left it out (per the rules).

## Items (topic id → document → passage)

| topic id | document | item |
|---|---|---|
| self-rated-health | ESS11 | C7 |
| activity-limitation | ESS11 | C8 |
| physical-activity | ESS11 | D4 |
| smoking | ESS11 | D5 |
| alcohol-frequency | ESS11 | D6 |
| depressive-feelings | ESS11 | D20 (battery stem + item) |
| working-hours | ESS11 | F30 |
| unemployment-experience | ESS11 | F36 |
| making-ends-meet | ESS11 | F42 |
| job-satisfaction | ESS5 | G53 |

Passages:

```
### C7 (lines 917-927)
C7       How is your health29 in general? Would you say it is… READ OUT…
                                                                     …very good,        1
                                                                             good,      2
                                                                               fair,    3
                                                                              bad,      4
                                                                    or, very bad?       5
footnote: 29 Physical and mental health.
### C8
C8       Are you hampered30 in your daily activities in any way by any longstanding
         illness, or disability, infirmity or mental health problem?
         IF YES, is that a lot or to some extent?
                                                                          Yes a lot     1
                                                               Yes to some extent       2
                                                                                No      3
footnote: 30 ‘Hampered’: limited, restricted in your daily activities.
### D4
~D4     On how many of the last 7 days did you walk quickly59, do sports or other
        physical activity for 30 minutes or longer?
        INTERVIEWER: To be included, physical activity does not have to
        have been continuous.
         WRITE IN NUMBER OF DAYS:
footnote: 1668:59 ‘walk quickly’ in the sense of ‘walk briskly’.
### D5
D560    CARD 35 Now thinking about smoking cigarettes. Which of the descriptions
        on this card best describes your smoking behaviour?
        INTERVIEWER: Include rolled tobacco but not pipes, cigars or electronic cigarettes.
                           I smoke daily, usually 10 or more cigarettes        1
                            I smoke daily, usually 9 or fewer cigarettes       2
                                                I smoke but not every day      3
                                          I don’t smoke now but I used to      4
                                         I have only smoked a few times        5
                                                    I have never smoked        6
footnote: 60 AMENDED ESS7 QUESTION: New answer categories have been added to distinguish between daily smokers
### D6
ASK ALL
~D6 CARD 36 In the last 12 months, that is since [MONTH, YEAR], how often have you
     had a drink containing alcohol? This could be wine, beer, cider61, spirits or other drinks
     containing alcohol. Please choose an answer from this card.
        PROGRAMMING NOTE: The [MONTH, YEAR] text should appear as the month and year 12
        months before the interview. E.g. if the interview is being carried out in March 2023, the text
        should refer to ‘since March 2022’. This also applies to D13, D14, D19 and D28.
                              Every day                             01
                              Several times a week                  02
                              Once a week                           03
                                                                                   ASK D7
                              2-3 times a month                     04
                              Once a month                          05
                              Less than once a month                06
                              Never                                 07            GO TO D11
                              (Refusal)                             77
                                                                                   ASK D7
                              (Don’t know)                          88
### D20 stem + item
                                                            41
CARD 45 I will now read out a list of the ways you might have felt or behaved during the past week. Using this
card, please tell me how much of the time during the past week…READ OUT…64
[Display before items D21-D27: STILL CARD 45 (IF NECESSARY: How much of the time during the past
week did you feel this way…?) READ OUT…]
                                                   None or
                                                    almost          Some                       All or
                                                  none of the       of the         Most of almost all               (Don’t
                                                     time            time          the time of the time (Refusal)   know)
~D20        …you felt depressed?                         1             2              3          4          7         8
### F30
F30    Regardless of your basic or contracted hours, how many hours
       {do/did} you normally work a week (in your main job), including
       any paid or unpaid overtime.
       INTERVIEWER: Acceptable range of responses is between 0 and
       168 hours.
                                                   TYPE IN HOURS:
### F36
F36  Have you ever been unemployed and seeking work
     for a period of more than three months?
                                                                 Yes     1   ASK F37
                                                                 No      2
### F42
 F42      CARD 81 Which of the descriptions on this card comes closest to how
          you feel127 about your household’s income nowadays?
                                           Living comfortably on present income      1
                                                      Coping on present income       2
                                            Finding it difficult on present income   3
                                    Finding it very difficult on present income      4
footnote:  [F43 Interviewer-coded variable removed]
### ESS5 G53
ASK TO THOSE WHOSE MAIN ACTIVITY = PAID WORK (code 1 at G12)
G53 CARD 86 How satisfied are you in your main job? Use this card where 0 is
    extremely dissatisfied and 10 is extremely satisfied.
      Extremely                                                                             Extremely     (Don’t
      dissatisfied                                                                           satisfied    know)
          00      01       02         03    04     05       06      07       08        09      10           88
```

More footnotes, quoted for context: `61 All countries should include ‘wine, beer and spirits’ as examples. If cider is not a well-known drink,` (D6). `64 The same translation for this battery should be used as in D5-D12 in ESS6.` (D20). `127 ‘Feel’: ‘describe’, ‘view’ or ‘see’.` (F42).

The catalogue values as stored, for comparison:
- self-rated-health: "How is your health in general? Would you say it is…" / "…very good, good, fair, bad, or, very bad?"
- activity-limitation: "Are you hampered in your daily activities in any way by any longstanding illness, or disability, infirmity or mental health problem? IF YES, is that a lot or to some extent?" / "Yes a lot · Yes to some extent · No"
- physical-activity: "On how many of the last 7 days did you walk quickly, do sports or other physical activity for 30 minutes or longer?" / "WRITE IN NUMBER OF DAYS"
- smoking: "Now thinking about smoking cigarettes. Which of the descriptions on this card best describes your smoking behaviour?" / six labels as printed
- alcohol-frequency: "In the last 12 months, that is since [MONTH, YEAR], how often have you had a drink containing alcohol? This could be wine, beer, cider, spirits or other drinks containing alcohol. Please choose an answer from this card." / seven labels as printed
- depressive-feelings: "I will now read out a list of the ways you might have felt or behaved during the past week. Using this card, please tell me how much of the time during the past week…you felt depressed?" / "None or almost none of the time · Some of the time · Most of the time · All or almost all of the time". The battery stem and item D20 are joined at the printed ellipsis; the duplicate "…" and "READ OUT…" are dropped.
- working-hours: "Regardless of your basic or contracted hours, how many hours {do/did} you normally work a week (in your main job), including any paid or unpaid overtime." / "TYPE IN HOURS"
- unemployment-experience: "Have you ever been unemployed and seeking work for a period of more than three months?" / "Yes · No"
- making-ends-meet: "Which of the descriptions on this card comes closest to how you feel about your household’s income nowadays?" / four labels as printed
- job-satisfaction: "How satisfied are you in your main job? Use this card where 0 is extremely dissatisfied and 10 is extremely satisfied." / "0 Extremely dissatisfied … 10 Extremely satisfied"

## Topics with `standardQuestion: null`

- **life-expectancy**: an aggregate official statistic, calculated from death and population figures. There's no survey item.
- **unmet-medical-need**: the sources are already-aggregated Eurostat tables (EU-SILC and EHIS). I didn't fetch the EU-SILC/EHIS questionnaire text, so I give no wording.
- **unemployment-rate**: an aggregate official statistic (ILO-definition Labour Force Survey rates; German registered unemployment). There's no single respondent question.
- **gender-pay-gap**: calculated from employers' earnings records (Structure of Earnings Survey / Earnings Survey), not asked of people.
- **poverty-risk**: an indicator calculated from household income (EU-SILC), not a single question.

## Source checks beyond check-links

- **Eurostat codes:** every code (hlth_silc_01, hlth_silc_06, hlth_silc_08, hlth_ehis_sk1e, hlth_ehis_al1e, hlth_ehis_pe2e, hlth_ehis_mh1e, hlth_ehis_un1e, demo_mlexpec, ilc_pw15, ilc_mdes09, lfsa_ewhan2, une_ltu_a, une_rt_a, sdg_05_20, ilc_li02) was confirmed in two places: the Eurostat catalogue TOC (https://ec.europa.eu/eurostat/api/dissemination/catalogue/toc/txt?lang=en, for the title and the data start/end years used in `coverage`), and the statistics API (`/api/dissemination/statistics/1.0/data/<code>?lastTimePeriod=1`, for the dataset label and the country list). This was needed because the Data Browser URL returns HTTP 200 even for a code that doesn't exist (tested with `nosuchcode_xx`).
- **ESS data files:** the ess.sikt.no datafile UUIDs come from the landingPage fields of the data.norge.no (DCAT) records "ESS11 - integrated file, edition 4.3" (31 countries, temporal 2023-03-08 to 2024-12-01) and "ESS5 - integrated file, edition 3.6" (28 countries, temporal 2010-08-31 to 2013-10-10). The ESS11 UUID also appears on europeansocialsurvey.org/data-portal. The ESS FAQ says the data are free for non-commercial use after a short registration, hence `access: 'registration'`.
- **WHO GHO pages:** titles checked from the HTML. Coverage: life expectancy ("183 WHO Member States", "1990-2021" in the page's methods text); physical activity (2000–2022, which matches GHO OData NCD_PAA, 2000–2022). For alcohol I couldn't confirm a year range from the page, so I wrote only "Countries worldwide".
- **Destatis tables:** the table content was read from the HTML. Life expectancy: Länder + Germany, life table 2023/2025. Unemployment: lrarb001, Germany / former territory / new Länder, 1991–2025. Gender pay gap: ugpg-01, Germany / Western / Eastern, 2006–2026. AROPE: 2025.
