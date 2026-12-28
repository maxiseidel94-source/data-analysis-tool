// Education topics. Standardised wording is copied word for word from the questionnaire in `document`
// (interviewer instructions, card numbers and footnote markers left out). The copied passages are quoted in
// .superpowers/sdd/2026-12-28-topic-finder/evidence/task-4-evidence.md.

const ESS11_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf';

const ESS11_DATA = {
  name: 'European Social Survey Round 11 (integrated data file)',
  publisher: 'ESS ERIC (data portal run by Sikt)',
  url: 'https://ess.sikt.no/en/datafile/242aaa39-3bbb-40f5-98bf-bfb1ce53d8ef',
  coverage: '31 European countries, fieldwork 2023–2024',
  access: 'registration',
  format: 'CSV, SPSS, Stata',
};

const ESS10_DATA = {
  name: 'European Social Survey Round 10 (integrated data file)',
  publisher: 'ESS ERIC (data portal run by Sikt)',
  url: 'https://ess.sikt.no/en/datafile/f37d014a-6958-42d4-b03b-17c29e481d3d',
  coverage: 'European countries, fieldwork 2020–2022',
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
    id: 'years-of-education',
    area: 'education',
    title: 'How many years people spent in education',
    researchQuestion: 'How many years of education do people have, and is it different for younger and older people or for men and women?',
    standardQuestion: {
      wording: 'About how many years of education have you completed, whether full-time or part-time? Please report these in full-time equivalents and include compulsory years of schooling.',
      scale: 'Answer: a number (years)',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'F16',
      document: ESS11_Q,
    },
    variables: [
      { name: 'years of education', type: 'number' },
      { name: 'age group', type: 'category', note: 'make bands from age in Process' },
      { name: 'sex', type: 'category' },
      { name: 'country', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Average, lowest and highest number of years.' },
      { id: 'groupMeans', hint: 'Average years of education by age group: did younger people stay in education longer?' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'Self-reported and rounded to whole years. Part-time study is counted as full-time years (for example, two years part-time count as about one year). Compulsory school years are included.',
  },
  {
    id: 'education-system-rating',
    area: 'education',
    title: 'What people think of their country’s education system',
    researchQuestion: 'How do people rate the state of education in their country, and do younger and older people see it differently?',
    standardQuestion: {
      wording: 'Now, using this card, please say what you think overall about the state of education in [country] nowadays?',
      scale: '0 Extremely bad … 10 Extremely good',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'B31',
      document: ESS11_Q,
    },
    variables: [
      { name: 'rating of education (0–10)', type: 'number' },
      { name: 'age group', type: 'category' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Average rating and how spread out the answers are.' },
      { id: 'groupMeans', hint: 'Average rating by country or by age group.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'An opinion, not a test of school quality. In the ESS "the state of education" covers quality, access and how well the system works. The same question was asked in Round 10, so you can compare the two rounds.',
  },
  {
    id: 'tertiary-attainment',
    area: 'education',
    title: 'People with a university or college degree',
    researchQuestion: 'What share of young adults have a university or college degree, and how has this changed over the years?',
    standardQuestion: null,
    variables: [
      { name: 'share with a degree (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'sex', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share.' },
      { id: 'groupMeans', hint: 'Average share by country, or by sex.' },
    ],
    sources: [
      eurostat('sdg_04_20', 'Persons aged 25-34 with tertiary educational attainment level', `${EU_PLUS}, 2000–2025`),
      eurostat('edat_lfse_03', 'Population in private households by educational attainment level', `${EU_PLUS}, 1992–2025`),
      {
        name: 'Educational attainment of the population in Germany',
        publisher: 'Statistisches Bundesamt (Destatis), from the microcensus',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Education-Research-Culture/Educational-Level/Tables/educational-attainment-population-germany.html',
        coverage: 'Germany, people aged 15 and over, 2011–2019',
        access: 'free',
      },
    ],
    notes: 'Official statistics, no survey question. "Tertiary" means university, college or similar higher education. The German table uses German school and vocational qualifications, so it is not directly comparable with the Eurostat figures.',
  },
  {
    id: 'early-school-leavers',
    area: 'education',
    title: 'Young people who leave education early',
    researchQuestion: 'How many young people leave school or training early, and is this more common in the countryside or in cities?',
    standardQuestion: null,
    variables: [
      { name: 'early leavers (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'type of area (city, town, rural)', type: 'category', note: 'from the second table' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share of early leavers.' },
      { id: 'groupMeans', hint: 'Average share by type of area or by country.' },
    ],
    sources: [
      eurostat('edat_lfse_14', 'Early leavers from education and training by labour status', `${EU_PLUS}, 1992–2025`),
      eurostat('edat_lfse_30', 'Early leavers from education and training by degree of urbanisation', `${EU_PLUS}, 2000–2025`),
    ],
    notes: 'Official statistics, no survey question. Eurostat counts young people aged 18–24 who left education with at most a lower secondary school qualification and are no longer in education or training.',
  },
  {
    id: 'neet-young-people',
    area: 'education',
    title: 'Young people not in work, education or training',
    researchQuestion: 'How many young people are neither working nor in education or training, and does it depend on their level of education?',
    standardQuestion: null,
    variables: [
      { name: 'NEET rate (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'education level', type: 'category', note: 'from the second table' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average rate.' },
      { id: 'groupMeans', hint: 'Average rate by education level or by country.' },
    ],
    sources: [
      eurostat('edat_lfse_20', 'Young persons neither in employment nor in education and training by labour status (NEET rates)', `${EU_PLUS}, 2000–2025`),
      eurostat('edat_lfse_21', 'Young persons neither in employment nor in education and training by educational attainment level (NEET rates)', `${EU_PLUS}, 2000–2025`),
    ],
    notes: 'Official statistics, no survey question. "NEET" stands for "neither in employment nor in education or training". The tables offer several age bands (for example 15–24 or 15–29); pick one and keep it, because the rate changes a lot with age.',
  },
  {
    id: 'adult-learning',
    area: 'education',
    title: 'Adults who keep learning',
    researchQuestion: 'How many adults take part in education or training, and is it different for men and women or between age groups?',
    standardQuestion: null,
    variables: [
      { name: 'participation rate (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'age group', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average participation.' },
      { id: 'groupMeans', hint: 'Average participation by age group or by country.' },
    ],
    sources: [
      eurostat('trng_lfse_01', 'Participation rate in education and training (last 4 weeks)', `${EU_PLUS}, 1992–2025`),
      {
        name: 'Continuing education and training: participation in courses in enterprises',
        publisher: 'Statistisches Bundesamt (Destatis)',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Education-Research-Culture/Continuing-Education/Tables/cvts-participation.html',
        coverage: 'Germany, employees of enterprises that offer courses, 2020',
        access: 'free',
      },
    ],
    notes: 'Official statistics, no survey question. Eurostat counts any education or training in the 4 weeks before the survey. The German table only covers job-related courses in enterprises that offer them, so it measures something narrower.',
  },
  {
    id: 'low-achievers-pisa',
    area: 'education',
    title: '15-year-olds with low skills in reading, maths and science',
    researchQuestion: 'What share of 15-year-olds have low skills in reading, maths or science, and how has this changed between test years?',
    standardQuestion: null,
    variables: [
      { name: 'low achievers (%)', type: 'number' },
      { name: 'subject (reading, maths, science)', type: 'category' },
      { name: 'test year', type: 'number' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share of low achievers.' },
      { id: 'groupMeans', hint: 'Average share by subject or by country.' },
    ],
    sources: [
      eurostat('sdg_04_40', 'Low achieving 15-year-olds in reading, mathematics and science by sex', 'EU countries and other countries, PISA test years 2000–2025'),
      eurostat('educ_outc_pisa', 'Low achieving and top performing 15-year-olds in reading, mathematics and science by sex', 'EU countries and other countries, PISA test years 2000–2025'),
    ],
    notes: 'Official statistics from the OECD PISA school tests, no survey question. "Low achieving" means scoring below a basic skill level in the test. PISA runs only every few years, so there are gaps between years.',
  },
  {
    id: 'early-childhood-education',
    area: 'education',
    title: 'Young children in kindergarten and pre-school',
    researchQuestion: 'What share of children aged 3 and over go to kindergarten or pre-school, and how much does this differ between countries?',
    standardQuestion: null,
    variables: [
      { name: 'children in early education (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share.' },
      { id: 'groupMeans', hint: 'Average share by country.' },
    ],
    sources: [
      eurostat('sdg_04_31', 'Participation in early childhood education by sex (children aged 3 and over)', `${EU_PLUS}, 2013–2025`),
      eurostat('educ_uoe_enrp01', 'Pupils enrolled in early childhood education by sex, type of institution and intensity of participation', `${EU_PLUS}, 2012–2025`),
    ],
    notes: 'Official statistics, no survey question. The first table gives a share (%); the second gives numbers of children, so do not mix them in one column.',
  },
];
