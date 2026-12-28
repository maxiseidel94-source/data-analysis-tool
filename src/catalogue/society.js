// Society & opinions topics. Standardised wording is copied word for word from the questionnaire in `document`
// (interviewer instructions, card numbers and footnote markers left out). `wordingDe` is copied the same way from
// the official German ESS Round 11 questionnaire ("Zusammen|Leben heute", Deutsche Teilstudie des ESS, Welle 11):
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

const ESS11 = { survey: 'European Social Survey (ESS)', year: 'Round 11 (2023/24)', document: ESS11_Q };

export default [
  {
    id: 'life-satisfaction',
    area: 'society',
    title: 'How satisfied people are with their life',
    researchQuestion: 'How satisfied are people with their life as a whole, and does it differ by age, income or country?',
    standardQuestion: {
      wording: 'All things considered, how satisfied are you with your life as a whole nowadays? Please answer using this card, where 0 means extremely dissatisfied and 10 means extremely satisfied.',
      wordingDe: 'Wie zufrieden sind Sie - alles in allem - mit Ihrem gegenwärtigen Leben? Bitte antworten Sie anhand von Liste 11. 0 bedeutet äußerst unzufrieden und 10 äußerst zufrieden.',
      documentDe: ESS11_DE,
      scale: '0 Extremely dissatisfied … 10 Extremely satisfied',
      item: 'B27',
      ...ESS11,
    },
    variables: [
      { name: 'life satisfaction', type: 'number', note: '0 to 10' },
      { name: 'age group', type: 'category' },
      { name: 'household income group', type: 'category', note: 'optional' },
      { name: 'country', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average and the spread of the 0–10 scores.' },
      { id: 'groupMeans', hint: 'Average life satisfaction by age group or by income group.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('ilc_pw01', 'Overall life satisfaction by sex, age and educational attainment', `${EU_PLUS}, 2013–2025 (not every year)`),
      ESS10_DATA,
    ],
    notes: 'A 0–10 score can be treated as a number, so averages make sense. Eurostat’s figures come from a different survey (EU-SILC) with its own wording, so they are not exactly the same as the ESS ones.',
  },
  {
    id: 'happiness',
    area: 'society',
    title: 'How happy people are',
    researchQuestion: 'How happy do people say they are, and are people who meet friends often happier?',
    standardQuestion: {
      wording: 'Taking all things together, how happy would you say you are? Please use this card.',
      wordingDe: 'Alles in allem betrachtet, was würden Sie sagen, wie glücklich sind Sie? Bitte sagen Sie es mir anhand von Liste 20.',
      documentDe: ESS11_DE,
      scale: '0 Extremely unhappy … 10 Extremely happy',
      item: 'C1',
      ...ESS11,
    },
    variables: [
      { name: 'happiness', type: 'number', note: '0 to 10' },
      { name: 'how often meeting friends', type: 'category', note: 'ESS question C2, optional' },
      { name: 'age group', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average and the spread of the 0–10 scores.' },
      { id: 'groupMeans', hint: 'Average happiness by how often people meet friends, relatives or colleagues.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'Happiness (a feeling) and life satisfaction (a judgement about one’s life as a whole) are related but not the same; the ESS asks both.',
  },
  {
    id: 'trust-in-people',
    area: 'society',
    title: 'Trust in other people',
    researchQuestion: 'How much do people trust others, and does trust differ by age, education or country?',
    standardQuestion: {
      wording: 'Using this card, generally speaking, would you say that most people can be trusted, or that you can’t be too careful in dealing with people? Please tell me on a score of 0 to 10, where 0 means you can’t be too careful and 10 means that most people can be trusted.',
      wordingDe: 'Bitte benutzen Sie jetzt Liste 2. Ganz allgemein gesprochen: Glauben Sie, dass man den meisten Menschen vertrauen kann, oder dass man im Umgang mit anderen Menschen nicht vorsichtig genug sein kann? Bitte sagen Sie es mir anhand dieser Skala von 0 bis 10. 0 bedeutet, dass man nicht vorsichtig genug sein kann, und 10 bedeutet, dass man den meisten Menschen vertrauen kann.',
      documentDe: ESS11_DE,
      scale: '0 You can’t be too careful … 10 Most people can be trusted',
      item: 'A4',
      ...ESS11,
    },
    variables: [
      { name: 'trust in people', type: 'number', note: '0 to 10' },
      { name: 'education level', type: 'category' },
      { name: 'country', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average trust score.' },
      { id: 'groupMeans', hint: 'Average trust by education level or by country.' },
    ],
    sources: [
      ESS11_DATA,
      eurostat('ilc_pw03', 'Trust in others by sex, age and educational attainment', `${EU_PLUS}, 2013–2025 (not every year)`),
      ESS10_DATA,
    ],
    notes: '"You can’t be too careful" means you need to be wary of people. Eurostat’s figures come from a different survey (EU-SILC) with its own wording, so compare them with the ESS only roughly.',
  },
  {
    id: 'trust-in-parliament',
    area: 'society',
    title: 'Trust in parliament',
    researchQuestion: 'How much do people trust their country’s parliament, and does it differ by age or by interest in politics?',
    standardQuestion: {
      wording: 'Using this card, please tell me on a score of 0-10 how much you personally trust each of the institutions I read out. 0 means you do not trust an institution at all, and 10 means you have complete trust. Firstly… …[country]’s parliament?',
      wordingDe: 'Bitte benutzen Sie Liste 9 und sagen Sie mir zu jeder öffentlichen Einrichtung oder Personengruppe, die ich Ihnen nenne, wie sehr Sie persönlich jeder einzelnen davon vertrauen. Verwenden Sie dazu diese Skala von 0 bis 10. 0 bedeutet, dass Sie dieser Einrichtung oder Personengruppe überhaupt nicht vertrauen, und 10 bedeutet, dass Sie ihr voll und ganz vertrauen. Wie ist das mit... ...dem Bundestag?',
      documentDe: ESS11_DE,
      scale: '0 No trust at all … 10 Complete trust',
      item: 'B6',
      ...ESS11,
    },
    variables: [
      { name: 'trust in parliament', type: 'number', note: '0 to 10' },
      { name: 'interest in politics', type: 'category', note: 'ESS question B1, optional' },
      { name: 'age group', type: 'category' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average trust score.' },
      { id: 'groupMeans', hint: 'Average trust in parliament by interest in politics or by age group.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'This is the first row of a list: the same question is then asked about the legal system, the police, politicians, political parties, the European Parliament and the United Nations. In Germany "parliament" is the Bundestag.',
  },
  {
    id: 'interest-in-politics',
    area: 'society',
    title: 'Interest in politics',
    researchQuestion: 'How interested are people in politics, and does it differ by age, sex or education?',
    standardQuestion: {
      wording: 'How interested would you say you are in politics – are you…',
      wordingDe: 'Wie sehr interessieren Sie sich für Politik? Sind Sie...',
      documentDe: ESS11_DE,
      scale: 'very interested, quite interested, hardly interested, or, not at all interested?',
      item: 'B1',
      ...ESS11,
    },
    variables: [
      { name: 'interest in politics', type: 'category', note: '4 answers, from very to not at all' },
      { name: 'age group', type: 'category' },
      { name: 'education level', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people chose each answer.' },
      { id: 'crosstab', hint: 'Interest in politics by age group or by education level.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'The answers are coded from "very interested" (1) to "not at all interested" (4), so a higher code means less interest. Keep that in mind if you turn the answers into numbers.',
  },
  {
    id: 'voting-in-elections',
    area: 'society',
    title: 'Voting in national elections',
    researchQuestion: 'Who votes in national elections, and are young people less likely to vote than older people?',
    standardQuestion: {
      wording: 'Some people don’t vote nowadays for one reason or another. Did you vote in the last [country] national election in [month/year]?',
      wordingDe: 'Manche Menschen gehen heutzutage aus verschiedenen Gründen nicht zur Wahl. Wie ist das bei Ihnen? Haben Sie bei der letzten Bundestagswahl im September 2021 gewählt?',
      documentDe: ESS11_DE,
      scale: 'Yes · No · Not eligible to vote',
      item: 'B13',
      ...ESS11,
    },
    variables: [
      { name: 'voted in last election', type: 'category', note: 'yes / no / not eligible' },
      { name: 'age group', type: 'category' },
      { name: 'education level', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'frequencies', hint: 'Count how many people voted, did not vote or could not vote.' },
      { id: 'crosstab', hint: 'Voting by age group (leave out people who were not eligible).' },
    ],
    sources: [
      ESS11_DATA,
      {
        name: 'Voter Turnout Database',
        publisher: 'International IDEA',
        url: 'https://www.idea.int/data-tools/data/voter-turnout-database',
        coverage: 'Countries worldwide, presidential and parliamentary elections since 1945',
        access: 'free',
      },
      {
        name: 'Bundestag election 2025: results for Germany',
        publisher: 'The Federal Returning Officer (Die Bundeswahlleiterin)',
        url: 'https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse/bund-99.html',
        coverage: 'Germany, federal election 2025, with change since 2021',
        access: 'free',
      },
    ],
    notes: 'The share of survey respondents who say they voted is often not the same as the official turnout, so compare the two. In the German questionnaire the election asked about is the Bundestag election of September 2021.',
  },
  {
    id: 'satisfaction-with-democracy',
    area: 'society',
    title: 'Satisfaction with how democracy works',
    researchQuestion: 'How satisfied are people with the way democracy works in their country, and does it differ by region or age?',
    standardQuestion: {
      wording: 'And on the whole, how satisfied are you with the way democracy works in [country]? Still use this card.',
      wordingDe: 'Und wie zufrieden sind Sie - alles in allem - mit der Art und Weise, wie die Demokratie in Deutschland funktioniert? Bitte sagen Sie es mir noch einmal anhand von Liste 11.',
      documentDe: ESS11_DE,
      scale: '0 Extremely dissatisfied … 10 Extremely satisfied',
      item: 'B30',
      ...ESS11,
    },
    variables: [
      { name: 'satisfaction with democracy', type: 'number', note: '0 to 10' },
      { name: 'region', type: 'category', note: 'e.g. eastern and western Germany' },
      { name: 'age group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average and the spread of the 0–10 scores.' },
      { id: 'groupMeans', hint: 'Average satisfaction with democracy by region or by age group.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'The question is about how democracy works in practice in the country, not about how it ought to work. "Still use this card" refers to the 0–10 card used for the questions just before.',
  },
  {
    id: 'immigration-and-economy',
    area: 'society',
    title: 'Views on immigration and the economy',
    researchQuestion: 'Do people think immigration is good or bad for their country’s economy, and how do views differ by age or education?',
    standardQuestion: {
      wording: 'Would you say it is generally bad or good for [country]’s economy that people come to live here from other countries? Please use this card.',
      wordingDe: 'Was würden Sie sagen, ist es im Allgemeinen gut oder schlecht für die deutsche Wirtschaft, dass Zuwanderer hierher kommen? Bitte benutzen Sie Liste 17.',
      documentDe: ESS11_DE,
      scale: '0 Bad for the economy … 10 Good for the economy',
      item: 'B43',
      ...ESS11,
    },
    variables: [
      { name: 'immigration good or bad for the economy', type: 'number', note: '0 (bad) to 10 (good)' },
      { name: 'education level', type: 'category' },
      { name: 'age group', type: 'category', note: 'optional' },
    ],
    analyses: [
      { id: 'describe', hint: 'Look at the average score: below 5 leans "bad", above 5 leans "good".' },
      { id: 'groupMeans', hint: 'Average score by education level or by age group.' },
    ],
    sources: [ESS11_DATA, ESS10_DATA],
    notes: 'The German questionnaire says "Zuwanderer" (immigrants) where the English says "people come to live here from other countries". The ESS also asks whether cultural life is undermined or enriched by immigration (B44) and whether the country is made a worse or better place to live (B45).',
  },
];
