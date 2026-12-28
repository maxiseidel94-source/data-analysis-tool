// Step 0 · Topic (optional): pick a topic, see its standardised question and where to find data.
import { areas, topicsIn, searchTopics, getTopic, verifiedDate, cardBlocks, ANALYSES } from '../topics.js';
import { h, field, button, heading, info, remember, remembered, forget } from './dom.js';

export const TITLE = 'Find a topic';
export const LEAD = 'Not sure what to study? Pick a subject area to get a topic, a tested survey question where one exists, and where to find data. This step is optional.';

const ACCESS = { free: 'Free download', registration: 'Free with registration', request: 'On request' };
const SAMPLE_INPUTS = ['ss-kind', 'ss-margin', 'ss-p', 'ss-pop', 'ss-conf', 'ss-mm', 'ss-sd'];

const link = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text || url);

function topicCard(ctx, t) {
  const q = t.standardQuestion;
  const area = areas().find((a) => a.id === t.area);
  const chosen = ctx.state.topic === t.id;
  const std = q
    ? h('div', {},
      h('p', {}, q.wording),
      q.wordingDe ? h('p', { lang: 'de' }, q.wordingDe) : null,
      h('p', {}, h('strong', {}, 'Answer scale: '), q.scale),
      h('p', {}, h('strong', {}, 'Source: '), `${q.survey}, ${q.year}, item ${q.item}. `, link(q.document, 'Questionnaire (opens in a new tab)'),
        q.documentDe ? [' · ', link(q.documentDe, 'German questionnaire (opens in a new tab)')] : null))
    : h('p', { class: 'muted' }, 'No standard survey question: this topic uses ', h('span', {}, 'official statistics'), ' ', info('official statistics'), '.');
  const sources = h('ul', { class: 'sources' }, t.sources.map((s) => h('li', {},
    link(s.url, s.name), ` — ${s.publisher}. ${s.coverage}. ${ACCESS[s.access] || s.access}. ${s.format ? `Format: ${s.format}. ` : ''}`,
    h('span', { class: 'muted' }, `Last checked: ${verifiedDate(s.url) || 'not checked yet'}.`))));
  const vars = h('div', { class: 'table-wrap' }, h('table', {},
    h('thead', {}, h('tr', {}, ['Variable', 'Type', 'Note'].map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, t.variables.map((v) => h('tr', {}, h('td', {}, v.name), h('td', {}, v.type), h('td', {}, v.note || ''))))));
  return h('section', { class: 'card topic-card', id: 'topic-card', 'aria-label': `Topic: ${t.title}` },
    h('h2', { tabindex: '-1', id: 'topic-card-title' }, t.title),
    h('p', { class: 'muted' }, `Area: ${area ? area.label : t.area}`),
    h('p', {}, h('strong', {}, 'Research question: '), t.researchQuestion),
    heading(3, 'Standardised question', 'standardised question'), std,
    h('h3', {}, 'Variables you need'), vars,
    h('h3', {}, 'Suggested analyses'),
    h('ul', {}, t.analyses.map((a) => h('li', {}, h('strong', {}, `${ANALYSES[a.id]}: `), a.hint))),
    h('h3', {}, 'Data sources'), sources,
    h('h3', {}, 'Notes'), h('p', {}, t.notes),
    h('div', { class: 'buttons' },
      button(chosen ? 'Topic in use' : 'Use this topic', () => ctx.setTopic(t.id), { id: 'use-topic', class: 'primary' }),
      button('Plan my own survey', () => {
        ctx.setTopic(t.id);
        remember('plan-tab', 'sample');
        SAMPLE_INPUTS.forEach(forget);
        ctx.go('plan');
      }, { id: 'plan-survey', class: 'secondary' }),
      ctx.state.topic ? button('Clear topic', () => ctx.setTopic(null), { id: 'clear-topic', class: 'secondary' }) : null));
}

export function render(ctx) {
  const list = h('div', { id: 'topic-list' });
  const status = h('p', { class: 'muted', id: 'topic-status', role: 'status', 'aria-live': 'polite' });
  const cardBox = h('div', { id: 'topic-card-box' });
  const areaBox = h('div', { class: 'buttons', id: 'area-list', role: 'group', 'aria-label': 'Subject areas' });

  const showCard = () => {
    const t = getTopic(remembered('topic-view', ctx.state.topic));
    cardBox.replaceChildren(...(t ? [topicCard(ctx, t)] : []));
  };
  const fill = () => {
    const text = (remembered('topic-search', '') || '').trim();
    const area = remembered('topic-area', null);
    let found;
    let heading2 = null;
    if (text) found = searchTopics(text);
    else if (area) { found = topicsIn(area); heading2 = areas().find((a) => a.id === area)?.label; }
    else found = null;
    areaBox.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(!text && b.id === `area-${area}`)));
    if (found === null) { status.textContent = ''; list.replaceChildren(h('p', { class: 'muted' }, 'Pick a subject area above, or search all topics.')); return; }
    if (!found.length) { status.textContent = `No topics match "${text}". Try a shorter word or pick an area.`; status.id = 'topic-none'; list.replaceChildren(); return; }
    status.id = 'topic-status'; status.textContent = `${found.length} ${found.length === 1 ? 'topic' : 'topics'} found`;
    list.replaceChildren(
      h('h2', {}, text ? `Topics matching "${text}" (${found.length})` : heading2),
      h('ul', { class: 'topic-list' }, found.map((t) => h('li', {},
        h('button', {
          type: 'button', id: `topic-${t.id}`, class: 'topic-btn', 'aria-pressed': String(remembered('topic-view', null) === t.id),
          onclick: () => { remember('topic-view', t.id); fill(); showCard(); document.getElementById('topic-card-title')?.focus(); },
        }, h('strong', {}, t.title), h('span', { class: 'muted' }, ` — ${t.researchQuestion}`))))));
  };

  for (const a of areas()) {
    areaBox.append(button(`${a.label} (${a.count})`, () => {
      remember('topic-area', a.id); remember('topic-search', '');
      const s = document.getElementById('topic-search'); if (s) s.value = '';
      fill();
    }, { id: `area-${a.id}`, class: 'secondary', 'aria-pressed': 'false' }));
  }
  const search = field({ id: 'topic-search', label: 'Search all topics', inputmode: 'text', hint: 'For example "health", "housing" or "income". Topics are written in English.', cls: 'topic-search' });
  search.querySelector('input').addEventListener('input', (e) => { remember('topic-search', e.target.value); fill(); });

  const current = ctx.state.topic ? getTopic(ctx.state.topic) : null;
  const banner = current
    ? h('p', { class: 'muted', id: 'topic-current' }, `Chosen topic: ${current.title}`)
    : null;
  const out = h('div', { class: 'cards' },
    h('section', { class: 'card' }, banner, search, h('div', { class: 'label-row' }, h('strong', {}, 'Or pick a subject area')), areaBox),
    status, list, cardBox);
  fill(); showCard();
  return out;
}

export function section(ctx) {
  const t = ctx.state.topic ? getTopic(ctx.state.topic) : null;
  return t ? { title: 'Topic and question', blocks: cardBlocks(t) } : null;
}

export function status(ctx) {
  return ctx.state.topic ? 'done' : 'optional';
}

/** Shown at the top of Plan and Analyse when a topic is chosen; null otherwise. */
export function topicBanner(ctx) {
  const t = ctx.state.topic ? getTopic(ctx.state.topic) : null;
  if (!t) return null;
  return h('section', { class: 'card topic-banner', id: 'topic-banner', 'aria-label': 'Chosen topic' },
    h('p', {}, h('strong', {}, `Your topic: ${t.title}`)),
    h('p', {}, t.researchQuestion),
    h('p', { class: 'muted' }, `Suggested: ${t.analyses.map((a) => ANALYSES[a.id]).join(' · ')}`),
    button('Change', () => ctx.go('topic'), { id: 'topic-change', class: 'link' }));
}
