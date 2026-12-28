// Housing & living topics. Standardised wording is copied word for word from the questionnaire in `document`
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
const SILC_NOTE = 'Official statistics from the EU-SILC survey, no single standard question: each country asks it in its own questionnaire.';

export default [
  {
    id: 'city-or-countryside',
    area: 'housing',
    title: 'Living in the city or in the countryside',
    researchQuestion: 'How many people live in big cities, towns or the countryside, and do these groups differ, for example in age or income?',
    standardQuestion: {
      wording: 'Which phrase on this card best describes the area where you live?',
      scale: 'A big city · The suburbs or outskirts of a big city · A town or a small city · A country village · A farm or home in the countryside',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'F14',
      document: ESS11_Q,
    },
    variables: [
      { name: 'type of area', type: 'category', note: '5 answers from big city to farm' },
      { name: 'age group', type: 'category' },
      { name: 'household income group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people live in each type of area.' },
      { id: 'crosstab', hint: 'Type of area by age group: do young people live in cities more often?' },
    ],
    sources: [
      ESS11_DATA,
      ESS10_DATA,
      eurostat('ilc_lvho01', 'Distribution of population by degree of urbanisation, dwelling type and income group', `${EU_PLUS}, 2003–2025`),
    ],
    notes: 'In the ESS people describe their area themselves. Eurostat uses an official grouping of areas (cities, towns and suburbs, rural areas), so its numbers will not match the survey answers exactly.',
  },
  {
    id: 'housing-problems',
    area: 'housing',
    title: 'Problems with damp, noise and other faults at home',
    researchQuestion: 'How many people have problems such as damp, mould, noise or overcrowding at home, and who is affected most?',
    standardQuestion: {
      wording: 'Do any of the problems listed on this card apply to your accommodation? Just tell me which letters apply to you.',
      scale: 'Mould or rot in windows, doors or floors · Damp walls or leaking roof · Lack of indoor flushing toilet · Neither bath nor shower · Overcrowding · Extremely hot or extremely cold · Noise · Presence of insects or rodents (for example, mice) · (None of these)',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'F14a',
      document: ESS11_Q,
    },
    variables: [
      { name: 'problem named (yes/no), one column per problem', type: 'category' },
      { name: 'household income group', type: 'category' },
      { name: 'age group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people named each problem.' },
      { id: 'crosstab', hint: 'Damp or mould by income group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('ilc_mdho01', 'Total population living in a dwelling with a leaking roof, damp walls, floors or foundation, or rot in window frames or floor', `${EU_PLUS}, 2003–2023`),
      eurostat('ilc_mddw01', 'Noise from neighbours or from the street', `${EU_PLUS}, 2003–2023`),
    ],
    notes: 'People can name several problems, so the answers do not add up to 100%. Check the codebook to see how the answers are stored (often one column per problem). This version of the question, with noise and insects added, is new in ESS Round 11. The Eurostat tables come from a different survey (EU-SILC), so compare levels with care.',
  },
  {
    id: 'neighbourhood-safety',
    area: 'housing',
    title: 'Feeling safe in the neighbourhood after dark',
    researchQuestion: 'How safe do people feel walking alone in their area after dark, and is it different for women and men or for older people?',
    standardQuestion: {
      wording: 'How safe do you – or would you – feel walking alone in the area you live after dark? Do – or would – you feel…',
      scale: '...very safe, safe, unsafe, or, very unsafe?',
      survey: 'European Social Survey (ESS)',
      year: 'Round 11 (2023/24)',
      item: 'C6',
      document: ESS11_Q,
    },
    variables: [
      { name: 'feeling of safety', type: 'category', note: 'very safe to very unsafe (4 answers)' },
      { name: 'sex', type: 'category' },
      { name: 'age group', type: 'category' },
      { name: 'type of area', type: 'category', note: 'optional, from the area question' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count each answer.' },
      { id: 'crosstab', hint: 'Feeling of safety by sex, or by type of area.' },
    ],
    sources: [
      ESS11_DATA,
      ESS10_DATA,
      eurostat('ilc_mddw03', 'Crime, violence or vandalism in the area', `${EU_PLUS}, 2003–2023`),
    ],
    notes: 'A feeling, not a crime count: people who feel unsafe are not always in areas with more crime. "The area you live" means the local area or neighbourhood.',
  },
  {
    id: 'housing-cost-burden',
    area: 'housing',
    title: 'Housing costs that eat up a large part of income',
    researchQuestion: 'How many people spend a large share of their income on housing, and are people at risk of poverty affected more often?',
    standardQuestion: null,
    variables: [
      { name: 'housing cost overburden rate (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'poverty status', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average rate.' },
      { id: 'groupMeans', hint: 'Average rate by poverty status or by country.' },
    ],
    sources: [
      eurostat('ilc_lvho07a', 'Housing cost overburden rate by age, sex and poverty status', `${EU_PLUS}, 2003–2025`),
      {
        name: 'Share of housing costs and housing costs overburden',
        publisher: 'Statistisches Bundesamt (Destatis), from EU-SILC',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Housing/Tables/eurostat-share-housing-costs-mz-silc.html',
        coverage: 'Germany, 2020–2025',
        access: 'free',
      },
    ],
    notes: `${SILC_NOTE} "Overburdened" means the household spends more than 40% of its disposable income on housing. In Germany the survey changed in 2020, so do not compare 2020 onwards with earlier years.`,
  },
  {
    id: 'overcrowding',
    area: 'housing',
    title: 'Overcrowded homes',
    researchQuestion: 'How many people live in overcrowded homes, and are children or people at risk of poverty affected more often?',
    standardQuestion: null,
    variables: [
      { name: 'overcrowding rate (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'age group', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average rate.' },
      { id: 'groupMeans', hint: 'Average rate by age group or by country.' },
    ],
    sources: [
      eurostat('ilc_lvho05a', 'Overcrowding rate by age, sex and poverty status - total population', `${EU_PLUS}, 2003–2025`),
      {
        name: 'Living floor space of households',
        publisher: 'Statistisches Bundesamt (Destatis), from the microcensus',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Housing/Tables/average-living-floor-space-per-person-germany.html',
        coverage: 'Germany, 2018',
        access: 'free',
      },
    ],
    notes: `${SILC_NOTE} Eurostat calls a home overcrowded when it has fewer rooms than a set rule for the household’s size and ages. The German table gives living space in square metres per person instead, which is a different measure.`,
  },
  {
    id: 'home-ownership',
    area: 'housing',
    title: 'Owning or renting a home',
    researchQuestion: 'What share of people own their home and what share rent, and how does this differ between countries and household types?',
    standardQuestion: null,
    variables: [
      { name: 'share owning (%)', type: 'number' },
      { name: 'share renting (%)', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'household type', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share of owners.' },
      { id: 'groupMeans', hint: 'Average share of owners by household type or by country.' },
    ],
    sources: [
      eurostat('ilc_lvho02', 'Distribution of population by tenure status, type of household and income group', `${EU_PLUS}, 2003–2025`),
      {
        name: 'Type of use of the housing unit by households',
        publisher: 'Statistisches Bundesamt (Destatis), from the microcensus',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Housing/Tables/households-in-owner-occupied-property-germany.html',
        coverage: 'Germany, 2018',
        access: 'free',
      },
    ],
    notes: `${SILC_NOTE} Eurostat counts people; the German table counts households, so the shares are not the same.`,
  },
  {
    id: 'keeping-home-warm',
    area: 'housing',
    title: 'Not being able to keep the home warm',
    researchQuestion: 'How many people cannot afford to keep their home warm enough, and how much more often does this happen to people at risk of poverty?',
    standardQuestion: null,
    variables: [
      { name: 'share unable to keep home warm (%)', type: 'number' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'poverty status', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share.' },
      { id: 'groupMeans', hint: 'Average share by poverty status or by country.' },
    ],
    sources: [
      eurostat('ilc_mdes01', 'Inability to keep home adequately warm', `${EU_PLUS}, 2003–2025`),
      eurostat('sdg_07_60', 'Population unable to keep home adequately warm by poverty status', `${EU_PLUS}, 2003–2025`),
    ],
    notes: `${SILC_NOTE} It is the household’s own judgement of whether it can afford enough heating.`,
  },
  {
    id: 'housing-arrears',
    area: 'housing',
    title: 'Falling behind with rent, mortgage or utility bills',
    researchQuestion: 'How many people fall behind with rent, mortgage or utility bills, and are people at risk of poverty affected more often?',
    standardQuestion: null,
    variables: [
      { name: 'share in arrears (%)', type: 'number' },
      { name: 'type of bill (rent/mortgage or utilities)', type: 'category' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Highest, lowest and average share.' },
      { id: 'groupMeans', hint: 'Average share by type of bill or by country.' },
    ],
    sources: [
      eurostat('ilc_mdes06', 'Arrears on mortgage or rent payments', `${EU_PLUS}, 2003–2025`),
      eurostat('ilc_mdes07', 'Arrears on utility bills', `${EU_PLUS}, 2003–2025`),
      {
        name: 'Economic burden due to arrears of payment',
        publisher: 'Statistisches Bundesamt (Destatis), from EU-SILC',
        url: 'https://www.destatis.de/EN/Themes/Society-Environment/Housing/Tables/eurostat-burding-housing-rent-debtsmz-silc.html',
        coverage: 'Germany, 2020–2025',
        access: 'free',
      },
    ],
    notes: `${SILC_NOTE} "Arrears" means a payment was not made on time because the household could not afford it. "Utility bills" are bills for heating, electricity, gas, water and similar.`,
  },
  {
    id: 'house-prices',
    area: 'housing',
    title: 'How house prices change',
    researchQuestion: 'How fast have house prices risen or fallen in recent years, and is it different for new and existing homes?',
    standardQuestion: null,
    variables: [
      { name: 'house price index', type: 'number', note: 'a base year = 100' },
      { name: 'year', type: 'number' },
      { name: 'country', type: 'category' },
      { name: 'new or existing home', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Lowest, highest and average index.' },
      { id: 'groupMeans', hint: 'Average index for new versus existing homes, or by country.' },
    ],
    sources: [
      eurostat('prc_hpi_a', 'House price index - annual data', `${EU_PLUS}, 2005–2025`),
      {
        name: 'Residential property price indices',
        publisher: 'Statistisches Bundesamt (Destatis)',
        url: 'https://www.destatis.de/EN/Themes/Economy/Prices/Construction-Prices-And-Real-Property-Prices/Tables/House-price-index-building-land.html',
        coverage: 'Germany, quarterly, 2021–2026',
        access: 'free',
      },
    ],
    notes: 'Official statistics, no survey question. An index shows change, not prices in euros: 110 means prices are 10% higher than in the base year. Make sure both sources use the same base year before comparing them.',
  },
];
