// Health topics. Standardised wording is copied word for word from the questionnaire in `document`
// (interviewer instructions, card numbers and footnote markers left out). The copied passages are quoted in
// .superpowers/sdd/2026-12-28-topic-finder/evidence/task-3-evidence.md.

const ESS11_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf';

const ESS11_DATA = {
  name: 'European Social Survey Round 11 (integrated data file)',
  publisher: 'ESS ERIC (data portal run by Sikt)',
  url: 'https://ess.sikt.no/en/datafile/242aaa39-3bbb-40f5-98bf-bfb1ce53d8ef',
  coverage: '31 European countries, fieldwork 2023–2024',
  access: 'registration',
  format: 'CSV, SPSS, Stata',
};

const eurostat = (code, name, coverage) => ({
  name: `${name} (Eurostat ${code})`,
  publisher: 'Eurostat',
  url: `https://ec.europa.eu/eurostat/databrowser/view/${code}/default/table`,
  coverage,
  access: 'free',
});

const EU_PLUS = 'EU countries and several other European countries';

export default [
  {
    id: 'self-rated-health',
    area: 'health',
    title: 'How healthy people feel',
    researchQuestion: 'How do people rate their own health, and does it differ by age, sex or income?',
    standardQuestion: {
      wording: 'How is your health in general? Would you say it is…',
      scale: '…very good, good, fair, bad, or, very bad?',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'C7',
      document: ESS11_Q,
    },
    variables: [
      { name: 'self-rated health', type: 'category', note: 'very good to very bad (5 answers)' },
      { name: 'age group', type: 'category', note: 'make bands from age in Process' },
      { name: 'sex', type: 'category' },
      { name: 'household income group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people chose each answer.' },
      { id: 'crosstab', hint: 'Self-rated health by age group: do older people rate their health lower?' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('hlth_silc_01', 'Self-perceived health by sex, age and labour status', `${EU_PLUS}, 2008–2025`),
    ],
    notes: 'Self-reported: this is how people judge their own health, not a medical check-up. In the ESS "health" means physical and mental health.',
  },
  {
    id: 'activity-limitation',
    area: 'health',
    title: 'Long-term illness that limits daily life',
    researchQuestion: 'How many people are held back in daily life by a long-lasting illness or disability, and who is affected most?',
    standardQuestion: {
      wording: 'Are you hampered in your daily activities in any way by any longstanding illness, or disability, infirmity or mental health problem? IF YES, is that a lot or to some extent?',
      scale: 'Yes a lot · Yes to some extent · No',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'C8',
      document: ESS11_Q,
    },
    variables: [
      { name: 'limited by illness', type: 'category', note: 'a lot / to some extent / no' },
      { name: 'age group', type: 'category' },
      { name: 'main activity (working, retired, …)', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people are limited a lot, a bit or not at all.' },
      { id: 'crosstab', hint: 'Limitation by age group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('hlth_silc_06', 'Self-perceived long-standing limitations in usual activities due to health problem by sex, age and labour status', `${EU_PLUS}, 2008–2025`),
    ],
    notes: '"Hampered" means limited or restricted. The answer is self-reported. The Eurostat figures come from a different survey (EU-SILC) with its own question, so compare levels with care.',
  },
  {
    id: 'smoking',
    area: 'health',
    title: 'Smoking',
    researchQuestion: 'How common is smoking, and does it differ by age, sex or education?',
    standardQuestion: {
      wording: 'Now thinking about smoking cigarettes. Which of the descriptions on this card best describes your smoking behaviour?',
      scale: 'I smoke daily, usually 10 or more cigarettes · I smoke daily, usually 9 or fewer cigarettes · I smoke but not every day · I don’t smoke now but I used to · I have only smoked a few times · I have never smoked',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'D5',
      document: ESS11_Q,
    },
    variables: [
      { name: 'smoking behaviour', type: 'category', note: '6 answers; you can group them into daily / not daily / non-smoker' },
      { name: 'age group', type: 'category' },
      { name: 'education level', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each smoking answer.' },
      { id: 'crosstab', hint: 'Smoking by education level or by age group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('hlth_ehis_sk1e', 'Smoking of tobacco products by sex, age and educational attainment level', `${EU_PLUS}, survey waves 2014 and 2019`),
    ],
    notes: 'The ESS question counts rolled tobacco but not pipes, cigars or e-cigarettes. The Eurostat table is about all tobacco products, so the numbers do not measure quite the same thing.',
  },
  {
    id: 'alcohol-frequency',
    area: 'health',
    title: 'How often people drink alcohol',
    researchQuestion: 'How often do people drink alcohol, and does it differ between age groups and between men and women?',
    standardQuestion: {
      wording: 'In the last 12 months, that is since [MONTH, YEAR], how often have you had a drink containing alcohol? This could be wine, beer, cider, spirits or other drinks containing alcohol. Please choose an answer from this card.',
      scale: 'Every day · Several times a week · Once a week · 2-3 times a month · Once a month · Less than once a month · Never',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'D6',
      document: ESS11_Q,
    },
    variables: [
      { name: 'drinking frequency', type: 'category', note: '7 answers from every day to never' },
      { name: 'sex', type: 'category' },
      { name: 'age group', type: 'category' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each answer.' },
      { id: 'crosstab', hint: 'Drinking frequency by sex or by age group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('hlth_ehis_al1e', 'Frequency of alcohol consumption by sex, age and educational attainment level', `${EU_PLUS}, survey waves 2014 and 2019`),
      {
        name: 'Alcohol, total per capita (15+) consumption (in litres of pure alcohol)',
        publisher: 'World Health Organization (Global Health Observatory)',
        url: 'https://www.who.int/data/gho/data/indicators/indicator-details/GHO/total-(recorded-unrecorded)-alcohol-per-capita-(15-)-consumption',
        coverage: 'Countries worldwide',
        access: 'free',
      },
    ],
    notes: 'In the interview, [MONTH, YEAR] is replaced by the month and year 12 months earlier. The question is about how often, not how much. The WHO figure is litres of pure alcohol per person, a different measure.',
  },
  {
    id: 'physical-activity',
    area: 'health',
    title: 'Physical activity',
    researchQuestion: 'On how many days a week are people physically active, and who is least active?',
    standardQuestion: {
      wording: 'On how many of the last 7 days did you walk quickly, do sports or other physical activity for 30 minutes or longer?',
      scale: 'WRITE IN NUMBER OF DAYS',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'D4',
      document: ESS11_Q,
    },
    variables: [
      { name: 'active days in the last 7 days', type: 'number', note: '0 to 7' },
      { name: 'age group', type: 'category' },
      { name: 'sex', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Average and spread of active days.' },
      { id: 'groupMeans', hint: 'Average active days by age group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('hlth_ehis_pe2e', 'Time spent on health-enhancing (non-work-related) aerobic physical activity by sex, age and educational attainment level', `${EU_PLUS}, survey waves 2014 and 2019`),
      {
        name: 'Physical activity, insufficient, among adults aged 18+ years, prevalence (age-standardized estimate) (%)',
        publisher: 'World Health Organization (Global Health Observatory)',
        url: 'https://www.who.int/data/gho/data/indicators/indicator-details/GHO/prevalence-of-insufficient-physical-activity-among-adults-aged-18-years-(age-standardized-estimate)-(-)',
        coverage: 'Countries worldwide, 2000–2022',
        access: 'free',
      },
    ],
    notes: 'The 30 minutes do not have to be in one go. People often overestimate their own activity when asked.',
  },
  {
    id: 'depressive-feelings',
    area: 'health',
    title: 'Feeling depressed',
    researchQuestion: 'How often do people feel depressed, and is it more common in some groups (for example by age or income)?',
    standardQuestion: {
      wording: 'I will now read out a list of the ways you might have felt or behaved during the past week. Using this card, please tell me how much of the time during the past week…you felt depressed?',
      scale: 'None or almost none of the time · Some of the time · Most of the time · All or almost all of the time',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'D20',
      document: ESS11_Q,
    },
    variables: [
      { name: 'felt depressed in the past week', type: 'category', note: '4 answers from none to almost all of the time' },
      { name: 'age group', type: 'category' },
      { name: 'feeling about household income', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each answer.' },
      { id: 'crosstab', hint: 'Feeling depressed by age group or by income feeling.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('hlth_ehis_mh1e', 'Current depressive symptoms by sex, age and educational attainment level', `${EU_PLUS}, survey waves 2014 and 2019`),
    ],
    notes: 'This is one item from a short list of feelings in the past week. It is not a medical diagnosis of depression. Treat the answers as sensitive.',
  },
  {
    id: 'life-expectancy',
    area: 'health',
    title: 'Life expectancy',
    researchQuestion: 'How long can people expect to live, how has this changed over time, and how big is the gap between women and men?',
    standardQuestion: null,
    variables: [
      { name: 'life expectancy at birth (years)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country or region', type: 'category' },
      { name: 'sex', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average life expectancy.' },
      { id: 'groupMeans', hint: 'Average life expectancy by sex or by country.' },
    ],
    sources: [
      eurostat('demo_mlexpec', 'Life expectancy by age and sex', `${EU_PLUS}, 1960–2024`),
      {
        name: 'Life expectancy',
        publisher: 'World Health Organization (Global Health Observatory)',
        url: 'https://www.who.int/data/gho/data/indicators/indicator-details/GHO/life-expectancy',
        coverage: '183 WHO Member States, estimates for 1990–2021',
        access: 'free',
      },
      {
        name: 'Life expectancy by sex and Länder',
        publisher: 'Statistisches Bundesamt (Destatis)',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Population/Deaths-Life-Expectancy/Tables/liste-life-expectancy.html',
        coverage: 'Germany and its 16 Länder, life table 2023/2025',
        access: 'free',
      },
    ],
    notes: 'Official statistics calculated from death and population figures, not a survey. Life expectancy at birth is an average for a whole population, not a forecast for one person.',
  },
  {
    id: 'unmet-medical-need',
    area: 'health',
    title: 'Not getting the medical care you need',
    researchQuestion: 'How many people go without a medical examination they needed, and is cost, distance or waiting time the main reason?',
    standardQuestion: null,
    variables: [
      { name: 'share with unmet need (%)', type: 'number' },
      { name: 'main reason', type: 'category', note: 'for example too expensive, too far, waiting list' },
      { name: 'income group (quintile)', type: 'category' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Average and range of unmet need across countries.' },
      { id: 'groupMeans', hint: 'Average unmet need by income group.' },
    ],
    sources: [
      eurostat('hlth_silc_08', 'Self-reported unmet needs for medical examination by sex, age, main reason declared and income quintile', `${EU_PLUS}, 2008–2025`),
      eurostat('hlth_ehis_un1e', 'Self-reported unmet needs for health care by sex, age, specific reasons and educational attainment level', `${EU_PLUS}, survey waves 2014 and 2019`),
    ],
    notes: 'These tables are already summarised as percentages, so you compare countries or groups, not single people. The two tables come from different surveys and ask slightly different questions.',
  },
];
