// Environment & energy topics. Standardised wording is copied word for word from the questionnaire in `document`
// (interviewer instructions, card numbers and footnote markers left out). The copied passages are quoted in
// .superpowers/sdd/2026-12-28-topic-finder/evidence/task-4-evidence.md.

const ESS11_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2024-01/ESS%20Round%2011%20Source%20Questionnaire_FINAL_Alert%2004.pdf';
const ESS8_Q = 'https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf';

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

const ESS8_DATA = {
  name: 'European Social Survey Round 8 (integrated data file)',
  publisher: 'ESS ERIC (data portal run by Sikt)',
  url: 'https://ess.sikt.no/en/datafile/ffc43f48-e15a-4a1c-8813-47eda377c355',
  coverage: '23 countries, fieldwork 2016–2017',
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
    id: 'climate-change-worry',
    area: 'environment',
    title: 'How worried people are about climate change',
    researchQuestion: 'How worried are people about climate change, and does it differ by age, education or country?',
    standardQuestion: {
      wording: 'How worried are you about climate change?',
      scale: 'Not at all worried · Not very worried · Somewhat worried · Very worried · Extremely worried',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'C32',
      document: ESS11_Q,
    },
    variables: [
      { name: 'worry about climate change', type: 'category', note: '5 answers, from not at all to extremely worried' },
      { name: 'age group', type: 'category' },
      { name: 'education level', type: 'category', note: 'optional' },
      { name: 'country', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people chose each answer.' },
      { id: 'crosstab', hint: 'Worry by age group: are younger people more worried?' },
    ],
    sources: [ESS11_DATA, ESS8_DATA],
    notes: 'In ESS Round 11 people who said climate change is not happening (at C30) were not asked this question, so they are missing from the answers. The same question was asked in Round 8 (2016), so you can compare the two rounds.',
  },
  {
    id: 'climate-change-causes',
    area: 'environment',
    title: 'What people think causes climate change',
    researchQuestion: 'Do people think climate change is caused by nature, by human activity or by both, and does this differ between groups?',
    standardQuestion: {
      wording: 'Do you think that climate change is caused by natural processes, human activity, or both?',
      scale: 'Entirely by natural processes · Mainly by natural processes · About equally by natural processes and human activity · Mainly by human activity · Entirely by human activity · (I don’t think climate change is happening)',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'C30',
      document: ESS11_Q,
    },
    variables: [
      { name: 'view on causes of climate change', type: 'category', note: '5 answers plus "not happening"' },
      { name: 'age group', type: 'category' },
      { name: 'education level', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each answer.' },
      { id: 'crosstab', hint: 'Views on the causes by education level or by age group.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'The last answer, "I don’t think climate change is happening", is not on the show card; interviewers record it only if the person says so. Treat it as its own group, not as a missing answer.',
  },
  {
    id: 'energy-saving-at-home',
    area: 'environment',
    title: 'Saving energy in daily life',
    researchQuestion: 'How often do people try to reduce their energy use in daily life, and who does it most?',
    standardQuestion: {
      wording: 'There are some things that can be done to reduce energy use, such as switching off appliances that are not being used, walking for short journeys, or only using the heating or air conditioning when really needed. In your daily life, how often do you do things to reduce your energy use?',
      scale: 'Never · Hardly ever · Sometimes · Often · Very often · Always · (Cannot reduce energy use)',
      survey: 'European Social Survey (ESS)',
      year: 'Round 8 (2016/17)',
      item: 'D2',
      document: ESS8_Q,
    },
    variables: [
      { name: 'how often saving energy', type: 'category', note: '6 answers from never to always' },
      { name: 'age group', type: 'category' },
      { name: 'household income group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people chose each answer.' },
      { id: 'crosstab', hint: 'Energy saving by age group or by income group.' },
    ],
    sources: [
      ESS8_DATA,
      eurostat('nrg_d_hhq', 'Households energy consumption - quantities', `${EU_PLUS}, 2010–2024`),
    ],
    notes: 'Self-reported behaviour, asked in ESS Round 8 only. "Cannot reduce energy use" is not on the show card and is recorded only if the person says so. The Eurostat table shows how much energy households use in total, not what individual people do.',
  },
  {
    id: 'energy-price-worry',
    area: 'environment',
    title: 'Worry about energy being too expensive',
    researchQuestion: 'How worried are people that energy may be too expensive for many people, and is this linked to their own income?',
    standardQuestion: {
      wording: 'How worried are you that energy may be too expensive for many people in [country]?',
      scale: 'Not at all worried · Not very worried · Somewhat worried · Very worried · Extremely worried',
      survey: 'European Social Survey (ESS)',
      year: 'Round 8 (2016/17)',
      item: 'D12',
      document: ESS8_Q,
    },
    variables: [
      { name: 'worry about energy prices', type: 'category', note: '5 answers' },
      { name: 'household income group', type: 'category' },
      { name: 'country', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each answer.' },
      { id: 'crosstab', hint: 'Worry about energy prices by income group.' },
    ],
    sources: [
      ESS8_DATA,
      eurostat('nrg_pc_204', 'Electricity prices for household consumers - half-yearly data', 'EU countries and other European countries, half-yearly prices up to 2026'),
    ],
    notes: 'Asked in ESS Round 8 only (fieldwork 2016–2017), so it shows opinions from that time. The question asks about "many people in [country]", not about the person’s own bills. Just before it, the interviewer explains that the questions are about energy used at home for heating, lighting, cooking and electrical appliances.',
  },
  {
    id: 'fossil-fuel-tax-support',
    area: 'environment',
    title: 'Support for higher taxes on fossil fuels',
    researchQuestion: 'How many people support higher taxes on oil, gas and coal to reduce climate change, and who is for or against?',
    standardQuestion: {
      wording: 'To what extent are you in favour or against the following policies in [country] to reduce climate change? Increasing taxes on fossil fuels, such as oil, gas and coal.',
      scale: 'Strongly in favour · Somewhat in favour · Neither in favour nor against · Somewhat against · Strongly against',
      survey: 'European Social Survey (ESS)',
      year: 'Round 8 (2016/17)',
      item: 'D30',
      document: ESS8_Q,
    },
    variables: [
      { name: 'view on fossil fuel taxes', type: 'category', note: '5 answers' },
      { name: 'household income group', type: 'category' },
      { name: 'age group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many are in favour, neutral or against.' },
      { id: 'crosstab', hint: 'Support by income group: are people with lower incomes more often against?' },
    ],
    sources: [
      ESS8_DATA,
      eurostat('env_ac_tax', 'Environmental tax revenues', `${EU_PLUS}, 1995–2024`),
    ],
    notes: 'Part of a set of three policy questions in ESS Round 8 (D30–D32; the others are about subsidising renewable energy and banning the least energy-efficient appliances). The Eurostat table shows how much money governments actually raise from environmental taxes.',
  },
  {
    id: 'greenhouse-gas-emissions',
    area: 'environment',
    title: 'Greenhouse gas emissions',
    researchQuestion: 'How have greenhouse gas emissions changed since 1990, and which countries emit the most per person?',
    standardQuestion: null,
    variables: [
      { name: 'emissions (tonnes per person or million tonnes)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'source sector (energy, transport, …)', type: 'category', note: 'from the second table' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average emissions.' },
      { id: 'groupMeans', hint: 'Average emissions by country or by decade (make decades in Process).' },
    ],
    sources: [
      eurostat('sdg_13_10', 'Domestic net greenhouse gas emissions', `${EU_PLUS}, 1990–2025`),
      eurostat('env_air_gge', 'Greenhouse gas emissions by source sector', `${EU_PLUS}, 1990–2024`),
      {
        name: 'Indicator: Greenhouse gas emissions',
        publisher: 'Umweltbundesamt (German Environment Agency)',
        url: 'https://www.umweltbundesamt.de/en/data/environmental-indicators/indicator-greenhouse-gas-emissions',
        coverage: 'Germany, 1990–2025 (data as Excel file)',
        access: 'free',
      },
    ],
    notes: 'Official statistics, no survey question. Emissions are given in "CO2 equivalents", which puts all greenhouse gases on one scale. Compare countries per person, not in total, or big countries will always look worst.',
  },
  {
    id: 'renewable-energy-share',
    area: 'environment',
    title: 'Share of energy from renewable sources',
    researchQuestion: 'What share of energy comes from renewable sources such as wind and solar, and how fast is it growing?',
    standardQuestion: null,
    variables: [
      { name: 'renewable share (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'use (electricity, heating, transport)', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share.' },
      { id: 'groupMeans', hint: 'Average share by use (electricity, heating, transport) or by country.' },
    ],
    sources: [
      eurostat('nrg_ind_ren', 'Renewable energy share', `${EU_PLUS}, 2004–2025`),
      {
        name: 'Indicator: Share of renewables in gross final energy consumption',
        publisher: 'Umweltbundesamt (German Environment Agency)',
        url: 'https://www.umweltbundesamt.de/en/data/environmental-indicators/indicator-renewable-energy',
        coverage: 'Germany (data as Excel file)',
        access: 'free',
      },
    ],
    notes: 'Official statistics, no survey question. The share for electricity is usually much higher than the share for all energy, so always say which one you use.',
  },
  {
    id: 'waste-recycling',
    area: 'environment',
    title: 'How much household waste is recycled',
    researchQuestion: 'What share of municipal waste is recycled, and how has this changed over the years?',
    standardQuestion: null,
    variables: [
      { name: 'recycling rate (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average recycling rate.' },
      { id: 'groupMeans', hint: 'Average rate by country or by period.' },
    ],
    sources: [
      eurostat('sdg_11_60', 'Recycling rate of municipal waste', `${EU_PLUS}, 2000–2024`),
      eurostat('env_wasmun', 'Municipal waste by waste management operations', `${EU_PLUS}, 1995–2024`),
    ],
    notes: 'Official statistics, no survey question. "Municipal waste" is mainly household waste collected by or for local councils. The second table shows the amounts recycled, burned or landfilled.',
  },
];
