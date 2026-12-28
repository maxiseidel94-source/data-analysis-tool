// Population & demographics topics. Most use official statistics (standardQuestion: null). The two ESS items are
// copied word for word from the questionnaire in `document` (interviewer instructions and footnote markers left
// out); `wordingDe` comes from the official German ESS Round 11 questionnaire:
// https://stessrelpubprodwe.blob.core.windows.net/data/round11/fieldwork/germany/ESS11_questionnaires_DE.pdf
// The copied passages are quoted in .superpowers/sdd/2026-12-28-topic-finder/evidence/task-5-evidence.md.

const ESS11_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf';

const ESS11_DE = 'https://stessrelpubprodwe.blob.core.windows.net/data/round11/fieldwork/germany/ESS11_questionnaires_DE.pdf';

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

const destatis = (path, name, coverage) => ({
  name,
  publisher: 'Statistisches Bundesamt (Destatis)',
  url: `https://www.destatis.de/EN/Themes/Society-Environment/Population/${path}`,
  coverage,
  access: 'free',
});

const EU_PLUS = 'EU countries and several other European countries';

const ESS11 = { survey: 'European Social Survey (ESS)', year: 'Round 11 (2023/24)', document: ESS11_Q };

export default [
  {
    id: 'household-size',
    area: 'population',
    title: 'How many people live in a household',
    researchQuestion: 'How many people live together in a household, and how common are one-person households?',
    standardQuestion: {
      wording: 'Including yourself, how many people – including children – live here regularly as members of this household?',
      wordingDe: 'Wie viele Personen leben ständig in diesem Haushalt, Sie selbst eingeschlossen? Denken Sie dabei bitte auch an alle im Haushalt lebenden Kinder.',
      documentDe: ESS11_DE,
      scale: 'Answer: a number (people)',
      item: 'F1',
      ...ESS11,
    },
    variables: [
      { name: 'household size', type: 'number', note: 'number of people, including the person asked' },
      { name: 'age group', type: 'category' },
      { name: 'country or region', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average household size and the largest households.' },
      { id: 'groupMeans', hint: 'Average household size by age group of the person asked.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('ilc_lvph01', 'Average household size', `${EU_PLUS}, 2003–2025`),
      destatis('Households-Families/Tables/households.html', 'Households, by type of household', 'Germany, 1991–2025'),
    ],
    notes: 'In a survey of people, big households are counted once per person asked, not once per household, so averages from the ESS are not the same as the official average household size.',
  },
  {
    id: 'born-abroad',
    area: 'population',
    title: 'People born in another country',
    researchQuestion: 'What share of the population was born in another country, and how has it changed over time?',
    standardQuestion: {
      wording: 'Were you born in [country]?',
      wordingDe: 'Sind Sie in Deutschland geboren?',
      documentDe: ESS11_DE,
      scale: 'Yes · No',
      item: 'C21',
      ...ESS11,
    },
    variables: [
      { name: 'born in the country', type: 'category', note: 'yes / no' },
      { name: 'age group', type: 'category' },
      { name: 'year', type: 'category', note: 'for official time series' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people were born in the country and how many abroad.' },
      { id: 'crosstab', hint: 'Born abroad or not, by age group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('migr_pop3ctb', 'Population on 1 January by age group, sex and country of birth', `${EU_PLUS}, 1998–2025`),
      destatis('Migration-Integration/Tables/immigration-by-sex.html', 'Population in private households by immigration history', 'Germany, selected years 2005–2025'),
    ],
    notes: '"Born abroad" is not the same as "foreign citizen": many people born abroad have the citizenship of the country they live in. The Destatis table counts people with an "immigration history" (immigrants and their children), which is a wider group.',
  },
  {
    id: 'fertility-rate',
    area: 'population',
    title: 'How many children women have',
    researchQuestion: 'How many children does a woman have on average, and how has this changed over the years?',
    standardQuestion: null,
    variables: [
      { name: 'total fertility rate', type: 'number', note: 'average number of children per woman' },
      { name: 'year', type: 'category' },
      { name: 'country or region', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the lowest, highest and average fertility rate.' },
      { id: 'groupMeans', hint: 'Average fertility rate by country or by region (e.g. eastern and western Germany).' },
    ],
    sources: [
      eurostat('demo_find', 'Fertility indicators', `${EU_PLUS}, 1960–2024`),
      destatis('Births/Tables/birth-rate.html', 'Total period fertility rate', 'Germany, Western and Eastern Germany, 2021–2025'),
    ],
    notes: 'Official statistics, no survey question. The total fertility rate (average number of children per woman) is worked out from the birth rates of women of each age in one year, so it is not a count of real families.',
  },
  {
    id: 'population-ageing',
    area: 'population',
    title: 'An ageing population',
    researchQuestion: 'How fast is the population getting older, and how many older people are there for each person of working age?',
    standardQuestion: null,
    variables: [
      { name: 'share of people aged 65 and over', type: 'number', note: 'percent' },
      { name: 'median age', type: 'number', note: 'optional' },
      { name: 'year', type: 'category' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at how the share of older people ranges between countries.' },
      { id: 'groupMeans', hint: 'Average share of older people by year, to see the trend.' },
    ],
    sources: [
      eurostat('demo_pjanind', 'Population structure indicators at national level', `${EU_PLUS}, 1960–2025`),
      destatis('Current-Population/Tables/liste-agegroups-basis-2022.html', 'Population by age groups (from 2011)', 'Germany, 2011–2025'),
    ],
    notes: 'Official statistics, no survey question. The Eurostat table includes the median age, the share of people aged 65 and over and the "old-age dependency ratio" (for example people aged 65 or over compared with people aged 15 to 64).',
  },
  {
    id: 'migration-flows',
    area: 'population',
    title: 'People moving into and out of the country',
    researchQuestion: 'How many people move to the country and leave it each year, and how has net migration changed?',
    standardQuestion: null,
    variables: [
      { name: 'arrivals', type: 'number', note: 'people per year' },
      { name: 'departures', type: 'number', note: 'people per year' },
      { name: 'year', type: 'category' },
      { name: 'citizenship (own country / foreign)', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the highest and lowest yearly arrivals.' },
      { id: 'groupMeans', hint: 'Average yearly arrivals by citizenship group.' },
    ],
    sources: [
      eurostat('migr_imm1ctz', 'Immigration by age group, sex and citizenship', `${EU_PLUS}, 1998–2024`),
      destatis('Migration/Tables/migration-year-01.html', 'Migration between Germany and foreign countries, 1950 to 2025', 'Germany, 1950–2025'),
    ],
    notes: 'Official statistics, no survey question. "Net migration" means arrivals minus departures. Countries count migrants in different ways, so compare countries with care.',
  },
  {
    id: 'births-and-deaths',
    area: 'population',
    title: 'Births, deaths and population change',
    researchQuestion: 'Are more people born than die each year, and how much does migration change the population size?',
    standardQuestion: null,
    variables: [
      { name: 'live births', type: 'number', note: 'per year' },
      { name: 'deaths', type: 'number', note: 'per year' },
      { name: 'year', type: 'category' },
      { name: 'country', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at births minus deaths for each year.' },
      { id: 'groupMeans', hint: 'Average yearly births by country.' },
    ],
    sources: [
      eurostat('demo_gind', 'Population change - Demographic balance and crude rates at national level', `${EU_PLUS}, 1960–2026`),
      destatis('Births/Tables/birth-deaths.html', 'Population movement: births and deaths', 'Germany, 2021–2025'),
    ],
    notes: 'Official statistics, no survey question. The table also has "crude rates" (births, deaths and migration relative to the size of the population), which make countries of different size comparable.',
  },
  {
    id: 'leaving-parental-home',
    area: 'population',
    title: 'Young people leaving their parents’ home',
    researchQuestion: 'At what age do young people move out of their parents’ home, and how does this differ between countries?',
    standardQuestion: null,
    variables: [
      { name: 'average age when leaving home', type: 'number', note: 'years' },
      { name: 'sex', type: 'category' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the youngest and oldest average ages across countries.' },
      { id: 'groupMeans', hint: 'Average leaving age by sex.' },
    ],
    sources: [
      eurostat('yth_demo_030', 'Estimated average age of young persons leaving the parental household', `${EU_PLUS}, 2000–2025`),
      eurostat('ilc_lvps08', 'Persons living with their parents or contributing/benefiting from the household income (population aged 18 to 34 years)', `${EU_PLUS}, 2003–2025`),
    ],
    notes: 'Official statistics, no survey question. The leaving age is an estimate, not a count.',
  },
  {
    id: 'marriage-and-divorce',
    area: 'population',
    title: 'Marriages and divorces',
    researchQuestion: 'Are fewer people getting married than in the past, and how have divorce numbers changed?',
    standardQuestion: null,
    variables: [
      { name: 'marriages per 1,000 people', type: 'number' },
      { name: 'divorces per 1,000 people', type: 'number' },
      { name: 'year or decade', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the highest and lowest marriage rates.' },
      { id: 'groupMeans', hint: 'Average marriage rate by decade, to see the long-term trend.' },
    ],
    sources: [
      eurostat('demo_nind', 'Marriage indicators', `${EU_PLUS}, 1960–2024`),
      eurostat('demo_ndivind', 'Divorce indicators', `${EU_PLUS}, 1960–2024`),
      destatis('Marriages-Divorces-Life-Partnerships/Tables/lrbev06.html', 'Marriages, divorces (time series)', 'Germany, 1950–2023'),
    ],
    notes: 'Official statistics, no survey question. Use rates per 1,000 people rather than raw counts when you compare years or countries. Laws on divorce and same-sex marriage changed over time, which affects the numbers.',
  },
];
