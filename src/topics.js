import { CATALOGUE, VERIFIED } from './catalogue/index.js';

/** The four analyses a topic can suggest, with the button names used in the Analyse step. */
export const ANALYSES = {
  describe: 'Summary of numbers',
  frequencies: 'Count the answers',
  crosstab: 'Make a crosstab',
  groupMeans: 'Average by group',
};

const ACCESS = { free: 'Free download', registration: 'Free with registration', request: 'On request' };
const TYPES = ['number', 'category'];

const isText = (s) => typeof s === 'string' && s.trim() !== '';
const isHttps = (u) => typeof u === 'string' && /^https:\/\/[^\s/]+/.test(u);

/** Lower-case text with accents removed, so "uber" finds "über". */
function fold(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Areas with the number of topics in each. */
export function areas(cat = CATALOGUE) {
  return cat.areas.map((a) => ({ id: a.id, label: a.label, count: cat.topics.filter((t) => t.area === a.id).length }));
}

/** Topics of one area, sorted by title. */
export function topicsIn(areaId, cat = CATALOGUE) {
  return cat.topics.filter((t) => t.area === areaId).sort((a, b) => a.title.localeCompare(b.title, 'de'));
}

function searchText(t) {
  const q = t.standardQuestion;
  return fold([
    t.title, t.researchQuestion, q && q.wording, q && q.wordingDe,
    ...(t.sources || []).flatMap((s) => [s.name, s.publisher]),
  ].filter(Boolean).join(' \n '));
}

/** Topics matching the text in title, question, standard wording or sources. Blank text returns all. */
export function searchTopics(text, cat = CATALOGUE) {
  const words = fold(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [...cat.topics];
  return cat.topics.filter((t) => {
    const hay = searchText(t);
    return words.every((w) => hay.includes(w));
  });
}

/** One topic by id, or null. */
export function getTopic(id, cat = CATALOGUE) {
  return cat.topics.find((t) => t.id === id) || null;
}

/** The date a link was last checked, or null. */
export function verifiedDate(url, verified = VERIFIED) {
  return Object.prototype.hasOwnProperty.call(verified, url) ? verified[url] : null;
}

function isRealDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Local calendar day as YYYY-MM-DD (the day a person sees on their own clock). */
export function localDateString(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Checks the whole catalogue; returns plain-text problems (empty list = fine). */
export function validateCatalogue(cat = CATALOGUE, verified = VERIFIED, { minTopics = 40, maxTopics = 60, minPerArea = 4, today = new Date() } = {}) {
  const out = [];
  const todayStr = localDateString(today);
  const areaIds = new Set(cat.areas.map((a) => a.id));
  const seen = new Set();

  const checkLink = (id, field, url) => {
    if (!isHttps(url)) { out.push(`${id}: ${field} must be a link starting with https:// (found "${url ?? ''}").`); return; }
    const d = verifiedDate(url, verified);
    if (d === null) out.push(`${id}: ${field} has no "last checked" date in verified.js (${url}).`);
    else if (!isRealDate(d)) out.push(`${id}: ${field} has an invalid "last checked" date "${d}" (use YYYY-MM-DD).`);
    else if (d > todayStr) out.push(`${id}: ${field} has a "last checked" date in the future (${d}).`);
  };

  for (const [i, t] of cat.topics.entries()) {
    const id = isText(t.id) ? t.id : `topic #${i + 1}`;
    if (!isText(t.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) out.push(`${id}: id must be written in kebab-case, like "life-satisfaction".`);
    if (seen.has(t.id)) out.push(`${id}: id is used more than once.`);
    seen.add(t.id);
    if (!areaIds.has(t.area)) out.push(`${id}: area "${t.area}" is not one of the areas.`);
    if (!isText(t.title)) out.push(`${id}: title is missing.`);
    if (!isText(t.researchQuestion)) out.push(`${id}: researchQuestion is missing.`);
    if (!isText(t.notes)) out.push(`${id}: notes are missing.`);

    const q = t.standardQuestion;
    if (q !== null && q !== undefined) {
      if (typeof q !== 'object') out.push(`${id}: standardQuestion must be null or an object.`);
      else {
        for (const f of ['wording', 'scale', 'survey', 'item', 'year']) {
          if (!isText(q[f])) out.push(`${id}: standardQuestion.${f} is missing.`);
        }
        if (q.wordingDe !== undefined && !isText(q.wordingDe)) out.push(`${id}: standardQuestion.wordingDe is empty (leave it out if there is none).`);
        checkLink(id, 'standardQuestion.document', q.document);
        if (q.wordingDe !== undefined) checkLink(id, 'standardQuestion.documentDe', q.documentDe);
        else if (q.documentDe !== undefined) out.push(`${id}: standardQuestion.documentDe needs a wordingDe (or remove it).`);
      }
    } else if (q === undefined) {
      out.push(`${id}: standardQuestion is missing (use null if there is none).`);
    }

    if (!Array.isArray(t.variables) || t.variables.length < 2) out.push(`${id}: variables needs at least 2 entries.`);
    else t.variables.forEach((v, j) => {
      if (!isText(v && v.name)) out.push(`${id}: variables[${j}].name is missing.`);
      if (!TYPES.includes(v && v.type)) out.push(`${id}: variables[${j}].type must be "number" or "category".`);
    });

    if (!Array.isArray(t.analyses) || t.analyses.length < 1) out.push(`${id}: analyses needs at least 1 entry.`);
    else t.analyses.forEach((a, j) => {
      if (!a || !Object.prototype.hasOwnProperty.call(ANALYSES, a.id)) out.push(`${id}: analyses[${j}].id "${a && a.id}" is not one of ${Object.keys(ANALYSES).join(', ')}.`);
      if (!isText(a && a.hint)) out.push(`${id}: analyses[${j}].hint is missing.`);
    });

    if (!Array.isArray(t.sources) || t.sources.length < 2 || t.sources.length > 3) {
      out.push(`${id}: sources needs 2 or 3 entries (found ${Array.isArray(t.sources) ? t.sources.length : 0}).`);
    }
    (Array.isArray(t.sources) ? t.sources : []).forEach((s, j) => {
      for (const f of ['name', 'publisher', 'coverage']) {
        if (!isText(s && s[f])) out.push(`${id}: sources[${j}].${f} is missing.`);
      }
      if (!Object.prototype.hasOwnProperty.call(ACCESS, s && s.access)) out.push(`${id}: sources[${j}].access must be free, registration or request (found "${s && s.access}").`);
      checkLink(id, `sources[${j}].url`, s && s.url);
    });
  }

  const n = cat.topics.length;
  if (n < minTopics || n > maxTopics) out.push(`catalogue: has ${n} topics but should have ${minTopics} to ${maxTopics}.`);
  for (const a of areas(cat)) {
    if (a.count < minPerArea) out.push(`catalogue: area ${a.id} has ${a.count} topics but needs at least ${minPerArea}.`);
  }
  return out;
}

/** A topic card as report blocks (for export and the full report; links are plain text). */
export function cardBlocks(topic, verified = VERIFIED, cat = CATALOGUE) {
  const area = cat.areas.find((a) => a.id === topic.area);
  const q = topic.standardQuestion;
  const std = { heading: 'Standardised question' };
  if (q) {
    std.rows = [['Wording', q.wording]];
    if (q.wordingDe) std.rows.push(['German wording', q.wordingDe], ['German questionnaire', q.documentDe]);
    std.rows.push(['Answer scale', q.scale], ['Source', `${q.survey}, ${q.year}, item ${q.item}`], ['Questionnaire link', q.document]);
  } else {
    std.note = 'No standard survey question: this topic uses official statistics.';
  }
  return [
    { heading: `Topic: ${topic.title}`, rows: [['Area', area ? area.label : topic.area], ['Research question', topic.researchQuestion]] },
    std,
    { heading: 'Variables you need', table: { head: ['Variable', 'Type', 'Note'], rows: topic.variables.map((v) => [v.name, v.type, v.note || '']) } },
    { heading: 'Suggested analyses', rows: topic.analyses.map((a) => [ANALYSES[a.id], a.hint]) },
    {
      heading: 'Data sources',
      table: {
        head: ['Source', 'Publisher', 'Coverage', 'Access', 'Format', 'Link', 'Last checked'],
        rows: topic.sources.map((s) => [s.name, s.publisher, s.coverage, ACCESS[s.access] || s.access, s.format || '', s.url, verifiedDate(s.url, verified) || 'not checked yet']),
      },
    },
    { heading: 'Notes', note: topic.notes },
  ];
}
