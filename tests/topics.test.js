import test from 'node:test';
import assert from 'node:assert/strict';
import { ANALYSES, areas, topicsIn, searchTopics, getTopic, verifiedDate, validateCatalogue, cardBlocks, localDateString } from '../src/topics.js';
import { CATALOGUE, AREAS } from '../src/catalogue/index.js';

const AREA_IDS = ['health', 'work', 'education', 'environment', 'housing', 'society', 'population'];
const OPTS = { minTopics: 1, maxTopics: 10, minPerArea: 0 };
const U = (n) => `https://example.org/${n}`;

function topic(over = {}) {
  return {
    id: 'life-satisfaction', area: 'society', title: 'Lebenszufriedenheit',
    researchQuestion: 'How satisfied are people with their lives?',
    standardQuestion: {
      wording: 'All things considered, how satisfied are you with your life as a whole nowadays?',
      scale: '0 (extremely dissatisfied) to 10 (extremely satisfied)',
      survey: 'ESS', item: 'stflife', year: 'Round 10', document: U('ess-doc'),
    },
    variables: [{ name: 'satisfaction', type: 'number' }, { name: 'age group', type: 'category', note: 'optional' }],
    analyses: [{ id: 'describe', hint: 'Look at the average.' }],
    sources: [
      { name: 'ESS data', publisher: 'ESS ERIC', url: U('a'), coverage: '30 countries, 2002–2022', access: 'registration', format: 'CSV' },
      { name: 'SOEP', publisher: 'DIW Berlin', url: U('b'), coverage: 'Germany, 1984–2022', access: 'request' },
    ],
    notes: 'Compare countries carefully.',
    ...over,
  };
}
function topic2(over = {}) {
  return topic({
    id: 'noise', area: 'housing', title: 'Lärm über der Stadt', researchQuestion: 'Who is bothered by noise?',
    standardQuestion: null,
    sources: [
      { name: 'Eurostat table', publisher: 'Eurostat', url: U('c'), coverage: 'EU, 2010–2022', access: 'free' },
      { name: 'UBA data', publisher: 'Umweltbundesamt', url: U('d'), coverage: 'Germany', access: 'free' },
    ],
    ...over,
  });
}
const DATE = '2026-01-15';
function verifiedFor(...ts) {
  const v = {};
  for (const t of ts) {
    for (const s of t.sources) v[s.url] = DATE;
    if (t.standardQuestion) v[t.standardQuestion.document] = DATE;
  }
  return v;
}
function fixture(topics = [topic(), topic2()]) {
  return { areas: AREA_IDS.map((id) => ({ id, label: id.toUpperCase() })), topics };
}
const fxV = () => verifiedFor(topic(), topic2());
const problems = (topics, verified = fxV(), opts = OPTS, extra) => validateCatalogue(fixture(topics), verified, { ...opts, ...extra });
function assertProblem(list, id) {
  assert.ok(list.some((p) => p.includes(id)), `expected a problem naming ${id}, got ${JSON.stringify(list)}`);
}

test('valid fixture has no problems', () => {
  assert.deepEqual(validateCatalogue(fixture(), fxV(), OPTS), []);
});

test('each breakage names the topic id', () => {
  const cases = {
    'missing researchQuestion': topic({ researchQuestion: '' }),
    '1 source': topic({ sources: [topic().sources[0]] }),
    '4 sources': topic({ sources: [1, 2, 3, 4].map((n) => ({ ...topic().sources[0], url: U('a') + n })) }),
    'http url': topic({ sources: [{ ...topic().sources[0], url: 'http://example.org/a' }, topic().sources[1]] }),
    'bad access': topic({ sources: [{ ...topic().sources[0], access: 'maybe' }, topic().sources[1]] }),
    'bad analysis': topic({ analyses: [{ id: 'regression', hint: 'x' }] }),
    'unknown area': topic({ area: 'space' }),
    'standard question without scale': topic({ standardQuestion: { ...topic().standardQuestion, scale: undefined } }),
    '1 variable': topic({ variables: [{ name: 'a', type: 'number' }] }),
  };
  for (const [name, t] of Object.entries(cases)) {
    const v = { ...fxV(), ...verifiedFor(t) };
    assertProblem(problems([t, topic2()], v), 'life-satisfaction');
    assert.ok(problems([t, topic2()], v).length > 0, name);
  }
});

test('duplicate id', () => {
  assertProblem(problems([topic(), topic()]), 'life-satisfaction');
});

test('url missing from verified', () => {
  const v = fxV(); delete v[U('a')];
  assertProblem(problems([topic(), topic2()], v), 'life-satisfaction');
});

test('invalid and future verified dates', () => {
  assertProblem(problems([topic(), topic2()], { ...fxV(), [U('a')]: '2026-13-01' }), 'life-satisfaction');
  assertProblem(problems([topic(), topic2()], { ...fxV(), [U('a')]: '2999-01-01' }), 'life-satisfaction');
  assert.deepEqual(problems([topic(), topic2()], { ...fxV(), [U('a')]: '2026-12-28' }, OPTS, { today: new Date('2026-12-28T10:00:00Z') }), []);
  assertProblem(problems([topic(), topic2()], { ...fxV(), [U('a')]: '2026-12-29' }, OPTS, { today: new Date('2026-12-28T10:00:00Z') }), 'life-satisfaction');
});

test('document must be https and verified', () => {
  const t = topic({ standardQuestion: { ...topic().standardQuestion, document: 'http://example.org/x' } });
  assertProblem(problems([t, topic2()], { ...fxV(), 'http://example.org/x': DATE }), 'life-satisfaction');
});

test('default counts fail with 40 mentioned', () => {
  const list = validateCatalogue(fixture(), fxV());
  assert.ok(list.some((p) => p.includes('40')), JSON.stringify(list));
});

test('minPerArea is enforced', () => {
  const list = problems([topic(), topic2()], fxV(), { ...OPTS, minPerArea: 1 });
  assert.ok(list.some((p) => p.includes('health')));
});

test('search: case, accents, no hits, blank', () => {
  const fx = fixture();
  assert.deepEqual(searchTopics('LEBEN', fx).map((t) => t.id), ['life-satisfaction']);
  assert.deepEqual(searchTopics('uber', fx).map((t) => t.id), ['noise']);
  assert.deepEqual(searchTopics('über', fx).map((t) => t.id), ['noise']);
  assert.deepEqual(searchTopics('zzz', fx), []);
  assert.equal(searchTopics('  ', fx).length, 2);
  assert.equal(searchTopics('', fx).length, 2);
  assert.equal(searchTopics(undefined, fx).length, 2);
});

test('search matches wording, source names and publishers', () => {
  const fx = fixture();
  assert.equal(searchTopics('as a whole nowadays', fx)[0].id, 'life-satisfaction');
  assert.equal(searchTopics('umweltbundesamt', fx)[0].id, 'noise');
  assert.equal(searchTopics('eurostat table', fx)[0].id, 'noise');
});

test('areas, topicsIn sorted, getTopic', () => {
  const fx = fixture([topic({ id: 'b', area: 'society', title: 'Zeit' }), topic({ id: 'a', area: 'society', title: 'Ärger' }), topic2()]);
  assert.deepEqual(topicsIn('society', fx).map((t) => t.id), ['a', 'b']);
  assert.deepEqual(topicsIn('health', fx), []);
  const a = areas(fx);
  assert.equal(a.length, 7);
  assert.deepEqual(a.find((x) => x.id === 'society'), { id: 'society', label: 'SOCIETY', count: 2 });
  assert.equal(getTopic('nope', fx), null);
  assert.equal(getTopic('noise', fx).id, 'noise');
});

test('verifiedDate', () => {
  assert.equal(verifiedDate(U('a'), { [U('a')]: DATE }), DATE);
  assert.equal(verifiedDate(U('zz'), {}), null);
});

test('real catalogue shape and ANALYSES', () => {
  assert.deepEqual(AREAS.map((a) => a.id), AREA_IDS);
  assert.equal(CATALOGUE.areas, AREAS);
  assert.ok(Array.isArray(CATALOGUE.topics));
  assert.deepEqual(Object.keys(ANALYSES), ['describe', 'frequencies', 'crosstab', 'groupMeans']);
});

test('cardBlocks: six headings in order, last is Notes with standard question', () => {
  const t = topic(); const fx = fixture();
  const b = cardBlocks(t, fxV(), fx);
  assert.deepEqual(b.map((x) => x.heading), ['Topic: Lebenszufriedenheit', 'Standardised question', 'Variables you need', 'Suggested analyses', 'Data sources', 'Notes']);
  assert.ok(b[5].note.includes('Compare countries'));
  assert.deepEqual(b[0].rows[1], ['Research question', t.researchQuestion]);
  const sq = Object.fromEntries(b[1].rows);
  assert.equal(sq['Source'], 'ESS, Round 10, item stflife');
  assert.equal(sq['Questionnaire link'], U('ess-doc'));
  assert.deepEqual(b[2].table.head, ['Variable', 'Type', 'Note']);
  assert.deepEqual(b[3].rows[0], ['Summary of numbers', 'Look at the average.']);
  assert.deepEqual(b[4].table.head, ['Source', 'Publisher', 'Coverage', 'Access', 'Format', 'Link', 'Last checked']);
  assert.equal(b[4].table.rows[0][3], 'Free with registration');
  assert.equal(b[4].table.rows[1][3], 'On request');
  assert.equal(b[4].table.rows[0][6], DATE);
  assert.equal(b[4].table.rows[0][4], 'CSV');
  assert.equal(b[4].table.rows[1][4], '');
});

test('validator: documentDe is required, https and verified when wordingDe is present', () => {
  const base = topic().standardQuestion;
  const mk = (extra) => topic({ standardQuestion: { ...base, wordingDe: 'Wie zufrieden sind Sie?', ...extra } });
  const run = (t, v) => problems([t, topic2()], v, OPTS);
  const ok = mk({ documentDe: U('de-doc') });
  assert.deepEqual(run(ok, { ...fxV(), [U('de-doc')]: DATE }), []);
  assert.ok(run(mk({}), fxV()).some((p) => p.includes('documentDe')));
  assert.ok(run(mk({ documentDe: 'http://example.org/x' }), fxV()).some((p) => p.includes('documentDe') && p.includes('https')));
  assert.ok(run(ok, fxV()).some((p) => p.includes('documentDe') && p.includes('last checked')));
  const noDe = topic({ standardQuestion: { ...base, documentDe: U('de-doc') } });
  assert.ok(run(noDe, { ...fxV(), [U('de-doc')]: DATE }).some((p) => p.includes('documentDe')));
});

test('cardBlocks: German questionnaire row follows the German wording', () => {
  const de = topic({ standardQuestion: { ...topic().standardQuestion, wordingDe: 'Wie zufrieden sind Sie?', documentDe: U('de-doc') } });
  const labels = cardBlocks(de, fxV())[1].rows.map((r) => r[0]);
  const i = labels.indexOf('German wording');
  assert.equal(labels[i + 1], 'German questionnaire');
  assert.deepEqual(cardBlocks(de, fxV())[1].rows[i + 1], ['German questionnaire', U('de-doc')]);
});

test('cardBlocks: source rows contain the url as plain text', () => {
  const t = topic();
  const rows = cardBlocks(t, fxV(), fixture())[4].table.rows;
  t.sources.forEach((s, i) => assert.equal(rows[i][5], s.url));
});

test('cardBlocks: German wording shown when present, null question note, not checked yet', () => {
  const de = topic({ standardQuestion: { ...topic().standardQuestion, wordingDe: 'Wie zufrieden sind Sie?' } });
  assert.ok(cardBlocks(de, fxV())[1].rows.some(([l, v]) => /German/.test(l) && v === 'Wie zufrieden sind Sie?'));
  const n = cardBlocks(topic2(), {});
  assert.equal(n[1].note, 'No standard survey question: this topic uses official statistics.');
  assert.equal(n[4].table.rows[0][3], 'Free download');
  assert.equal(n[4].table.rows[0][6], 'not checked yet');
});

test('localDateString and validator use the local calendar day', () => {
  const lateEvening = new Date(2026, 11, 28, 23, 30); // local time, whatever the time zone
  const earlyMorning = new Date(2026, 11, 28, 0, 30);
  assert.equal(localDateString(lateEvening), '2026-12-28');
  assert.equal(localDateString(earlyMorning), '2026-12-28');
  for (const today of [lateEvening, earlyMorning]) {
    assert.deepEqual(problems([topic(), topic2()], { ...fxV(), [U('a')]: '2026-12-28' }, OPTS, { today }), []);
  }
});
