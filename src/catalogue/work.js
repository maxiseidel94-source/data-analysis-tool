// Work & income topics. Standardised wording is copied word for word from the questionnaire in `document`
// (interviewer instructions, card numbers and footnote markers left out). The copied passages are quoted in
// .superpowers/sdd/2026-12-28-topic-finder/evidence/task-3-evidence.md.

const ESS11_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf';
const ESS5_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS5_source_main_questionnaire.pdf';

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
    id: 'job-satisfaction',
    area: 'work',
    title: 'Job satisfaction',
    researchQuestion: 'How satisfied are people with their main job, and does it differ by type of work or working hours?',
    standardQuestion: {
      wording: 'How satisfied are you in your main job? Use this card where 0 is extremely dissatisfied and 10 is extremely satisfied.',
      scale: '0 Extremely dissatisfied … 10 Extremely satisfied',
      survey: 'European Social Survey (ESS)',
      year: 'Round 5 (2010)',
      item: 'G53',
      document: ESS5_Q,
    },
    variables: [
      { name: 'job satisfaction', type: 'number', note: '0 to 10' },
      { name: 'occupation or sector', type: 'category' },
      { name: 'hours worked per week', type: 'number', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Average and spread of job satisfaction.' },
      { id: 'groupMeans', hint: 'Average job satisfaction by occupation or sector.' },
    ],
    sources: [
      {
        name: 'European Social Survey Round 5 (integrated data file)',
        publisher: 'ESS ERIC (data portal run by Sikt)',
        url: 'https://ess.sikt.no/en/datafile/0189b86b-8aa4-4be3-88ad-39c58b02f19f',
        coverage: '28 countries, fieldwork 2010–2013',
        access: 'registration',
        format: 'CSV, SPSS, Stata',
      },
      eurostat('ilc_pw15', 'Satisfaction with the job by sex, age and educational attainment', `${EU_PLUS}, 2023`),
    ],
    notes: 'Asked only of people whose main activity was paid work. The ESS question is from 2010; Eurostat\'s 2023 figures come from a different survey (EU-SILC), so compare with care.',
  },
  {
    id: 'making-ends-meet',
    area: 'work',
    title: 'Getting by on your income',
    researchQuestion: 'How many households find it hard to live on their income, and who struggles most?',
    standardQuestion: {
      wording: 'Which of the descriptions on this card comes closest to how you feel about your household’s income nowadays?',
      scale: 'Living comfortably on present income · Coping on present income · Finding it difficult on present income · Finding it very difficult on present income',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'F42',
      document: ESS11_Q,
    },
    variables: [
      { name: 'feeling about household income', type: 'category', note: '4 answers from comfortable to very difficult' },
      { name: 'main source of household income', type: 'category', note: 'wages, pension, benefits, …' },
      { name: 'household size', type: 'number', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each answer.' },
      { id: 'crosstab', hint: 'Income feeling by main source of income.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('ilc_mdes09', 'Inability to make ends meet', `${EU_PLUS}, 2003–2025`),
    ],
    notes: 'This measures how people feel about their income, not the amount. People with the same income can answer differently.',
  },
  {
    id: 'working-hours',
    area: 'work',
    title: 'Working hours',
    researchQuestion: 'How many hours a week do people really work, and how does this differ between women and men or between jobs?',
    standardQuestion: {
      wording: 'Regardless of your basic or contracted hours, how many hours {do/did} you normally work a week (in your main job), including any paid or unpaid overtime.',
      scale: 'Answer: a number (hours)',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'F30',
      document: ESS11_Q,
    },
    variables: [
      { name: 'usual weekly hours', type: 'number', note: '0 to 168' },
      { name: 'sex', type: 'category' },
      { name: 'occupation or sector', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Average, median and spread of weekly hours.' },
      { id: 'groupMeans', hint: 'Average weekly hours by sex or by sector.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('lfsa_ewhan2', 'Average actual weekly hours worked in the main job by professional status, full-time/part-time employment and economic activity (NACE Rev. 2)', `${EU_PLUS}, 2008–2025`),
    ],
    notes: '{do/did} is "do" for people in paid work now and "did" for people answering about their last job, so keep only current workers if you want today\'s hours. The question counts overtime. Eurostat counts actual hours in one reference week, which is not quite the same.',
  },
  {
    id: 'unemployment-experience',
    area: 'work',
    title: 'Having been unemployed',
    researchQuestion: 'How many people have ever been unemployed for more than three months, and is this more common in some groups?',
    standardQuestion: {
      wording: 'Have you ever been unemployed and seeking work for a period of more than three months?',
      scale: 'Yes · No',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'F36',
      document: ESS11_Q,
    },
    variables: [
      { name: 'ever unemployed 3+ months', type: 'category', note: 'yes / no' },
      { name: 'age group', type: 'category' },
      { name: 'education level', type: 'category' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count yes and no.' },
      { id: 'crosstab', hint: 'Ever unemployed by education level.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('une_ltu_a', 'Long-term unemployment by sex - annual data', `${EU_PLUS}, 2003–2025`),
    ],
    notes: 'Older people have had more years in which it could happen, so compare within age groups. Eurostat counts people unemployed for 12 months or more right now, a different measure.',
  },
  {
    id: 'unemployment-rate',
    area: 'work',
    title: 'Unemployment rate',
    researchQuestion: 'How has the unemployment rate changed over time, and how does it differ between countries or regions?',
    standardQuestion: null,
    variables: [
      { name: 'unemployment rate (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country or region', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average rate.' },
      { id: 'groupMeans', hint: 'Average rate by country or by decade (make decades in Process).' },
    ],
    sources: [
      eurostat('une_rt_a', 'Unemployment by sex and age - annual data', `${EU_PLUS}, 2003–2025`),
      {
        name: 'Registered unemployed, unemployment rate by area',
        publisher: 'Statistisches Bundesamt (Destatis), from Federal Employment Agency data',
        url: 'https://www.destatis.de/EN/Themes/Labour/Labour-Market/Unemployment/Tables/lrarb001.html',
        coverage: 'Germany, former West and new Länder, 1991–2025',
        access: 'free',
      },
    ],
    notes: 'Official statistics, no survey question. Eurostat uses the international (ILO) definition of unemployment; the German table counts people registered as unemployed, which gives different numbers.',
  },
  {
    id: 'gender-pay-gap',
    area: 'work',
    title: 'Gender pay gap',
    researchQuestion: 'How much less do women earn per hour than men, and is the gap getting smaller?',
    standardQuestion: null,
    variables: [
      { name: 'gender pay gap (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country or region', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average gap.' },
      { id: 'groupMeans', hint: 'Average gap by country or by region (East/West Germany).' },
    ],
    sources: [
      eurostat('sdg_05_20', 'Gender pay gap in unadjusted form', `${EU_PLUS}, 2002–2024`),
      {
        name: 'Unadjusted Gender Pay Gap (GPG) by territory',
        publisher: 'Statistisches Bundesamt (Destatis)',
        url: 'https://www.destatis.de/EN/Themes/Labour/Earnings/GenderPayGap/Tables/ugpg-01-by-territory-gpg.html',
        coverage: 'Germany, Western and Eastern Germany, 2006–2026',
        access: 'free',
      },
    ],
    notes: 'The "unadjusted" gap compares average gross hourly pay of all women and all men. It does not take into account differences in job, hours or experience (that is the "adjusted" gap).',
  },
  {
    id: 'poverty-risk',
    area: 'work',
    title: 'Risk of poverty',
    researchQuestion: 'Which groups are most at risk of poverty, and how has the risk changed over time?',
    standardQuestion: null,
    variables: [
      { name: 'at-risk-of-poverty rate (%)', type: 'number' },
      { name: 'age group', type: 'category' },
      { name: 'sex', type: 'category' },
      { name: 'year or country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average rate.' },
      { id: 'groupMeans', hint: 'Average rate by age group.' },
    ],
    sources: [
      eurostat('ilc_li02', 'At-risk-of-poverty rate by poverty threshold, age and sex - EU-SILC and ECHP surveys', `${EU_PLUS}, 1995–2025`),
      {
        name: 'AROPE rate (at risk of poverty or social exclusion) and its sub-indicators by sex and age',
        publisher: 'Statistisches Bundesamt (Destatis)',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Income-Consumption-Living-Conditions/Living-Conditions-Risk-Poverty/Tables/arope-age-sex-mz-silc.html',
        coverage: 'Germany, 2025',
        access: 'free',
      },
    ],
    notes: '"At risk of poverty" usually means a household income below 60% of the middle (median) income in that country. It is a relative measure: it says nothing about the price of living in different countries.',
  },
];
