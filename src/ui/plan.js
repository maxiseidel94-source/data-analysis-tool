// Step 1 · Plan: calculators and the data-source advisor.
import {
  sampleSizeProportion, sampleSizeMean, marginOfError, proportionCI, meanCI, allocate, adjustForResponse,
} from '../planning.js';
import { QUESTIONS, recommend } from '../advisor.js';
import {
  h, info, field, radios, radioValue, readNumber, attempt, formError, showBlocks, resultBox,
  scaleChecked, button, remembered, remember, value, FieldError,
} from './dom.js';
import { formatNumber } from '../report.js';
import { topicBanner } from './topics.js';

export const TITLE = 'Plan your study';
export const LEAD = 'Work out how many people you need and how to find them. The usual settings are already filled in.';

const TABS = [
  { id: 'sample', label: 'Sample size' },
  { id: 'moe', label: 'Margin of error' },
  { id: 'ci', label: 'Confidence interval' },
  { id: 'groups', label: 'Group sizes' },
  { id: 'response', label: 'Response rate' },
  { id: 'advisor', label: 'Where to get data' },
];

const CONF = [
  { value: '0.95', label: '95 % (usual)' },
  { value: '0.9', label: '90 %' },
  { value: '0.99', label: '99 %' },
  { value: '0.8', label: '80 %' },
];

const confField = (id) => field({ id, label: 'How sure do you want to be?', term: 'confidence level', kind: 'select', options: CONF, value: '0.95' });
const popField = (id) => field({
  id, label: 'How many people are there in total? (optional)', term: 'population', inputmode: 'numeric',
  hint: 'Leave empty if you do not know or the group is very large.',
});
const pct = (x) => `${formatNumber(x * 100, { decimals: 2 })} %`;
const popText = (N) => (N ? String(N) : 'unknown / very large');

// RangeError messages from planning.js → the field they belong to.
const routes = (p) => [
  [/^Confidence/, `${p}-conf`],
  [/^Margin of error/, `${p}-margin`],
  [/^Expected proportion/, `${p}-p`],
  [/^Population/, `${p}-pop`],
  [/larger than the population/, `${p}-n`],
  [/^Standard deviation/, `${p}-sd`],
  [/^Number of successes/, `${p}-x`],
  [/^Sample size/, `${p}-n`],
  [/^Mean/, `${p}-mean`],
  [/^Total sample size/, `${p}-total`],
  [/response rate/, `${p}-rate`],
];

function save(ctx, tab, blocks) {
  ctx.state.planResults[tab] = blocks;
  ctx.refreshNav();
}

/* ---------- Sample size ---------- */

function sampleTab(ctx) {
  const box = resultBox('ss-result');
  const kindChanged = (k) => {
    document.getElementById('ss-prop').hidden = k !== 'prop';
    document.getElementById('ss-mean').hidden = k !== 'mean';
  };
  const kind = remembered('ss-kind', 'prop');
  const prop = h('div', { id: 'ss-prop', hidden: kind !== 'prop' },
    field({ id: 'ss-margin', label: 'Margin of error (± %)', term: 'margin of error', value: '5', hint: 'For example 5 means ±5 %.' }),
    field({ id: 'ss-p', label: 'Expected share of “yes” answers (%)', term: 'expected proportion', value: '50', hint: 'Keep 50 if you are not sure – it is the safe choice.' }));
  const mean = h('div', { id: 'ss-mean', hidden: kind !== 'mean' },
    field({ id: 'ss-mm', label: 'Margin of error (± in the units you measure)', term: 'margin of error', hint: 'For example 2 means the average should be within ±2 points.' }),
    field({ id: 'ss-sd', label: 'Expected standard deviation', term: 'standard deviation', hint: 'From an earlier study or a small test run, in the same units.' }));
  const calc = () => attempt('ss-form', routes('ss'), () => {
    const k = radioValue('ss-kind') || 'prop';
    const confidence = Number(value('ss-conf'));
    const population = readNumber('ss-pop', { label: 'Population', optional: true, integer: true, min: 1 });
    let r, blockRows, heading;
    if (k === 'prop') {
      const margin = readNumber('ss-margin', { label: 'Margin of error', min: 0, max: 100, minExclusive: true, maxExclusive: true }) / 100;
      const p = readNumber('ss-p', { label: 'Expected share', min: 0, max: 100, minExclusive: true, maxExclusive: true }) / 100;
      r = sampleSizeProportion({ confidence, margin, p, population });
      heading = 'Sample size for a share (proportion)';
      blockRows = [['Settings', `${pct(confidence)} confidence, ±${pct(margin)} margin, expected share ${pct(p)}, population ${popText(population)}`]];
    } else {
      const margin = readNumber('ss-mm', { label: 'Margin of error', min: 0, minExclusive: true });
      const sd = readNumber('ss-sd', { label: 'Expected standard deviation', min: 0, minExclusive: true });
      r = sampleSizeMean({ confidence, margin, sd, population });
      heading = 'Sample size for an average (mean)';
      blockRows = [['Settings', `${pct(confidence)} confidence, ±${formatNumber(margin)} margin, standard deviation ${formatNumber(sd)}, population ${popText(population)}`]];
    }
    const blocks = [{
      heading,
      rows: [
        ['People you need to ask', r.n, r.check],
        ...(population ? [['Before the small-population correction', r.n0]] : []),
        ['z value used', r.z.value, r.z],
        ...blockRows,
      ],
      note: 'This is the number of answers you need. If not everyone answers, use the Response rate tab to see how many people to invite.',
    }];
    ctx.state.lastN = r.n;
    for (const id of ['grp-total', 'rr-n']) { // hand the result to the next calculators if they are still empty
      const el = document.getElementById(id);
      if (el && !el.value.trim()) { el.value = String(r.n); remember(id, el.value); }
    }
    showBlocks(box, blocks);
    save(ctx, 'sample', blocks);
  });
  return h('div', { id: 'ss-form', class: 'form' },
    radios({ name: 'ss-kind', legend: 'What do you want to find out?', value: 'prop', onchange: kindChanged, options: [
      { value: 'prop', label: 'A share of people (for example: % who agree)' },
      { value: 'mean', label: 'An average (for example: average income)' },
    ] }),
    confField('ss-conf'), prop, mean, popField('ss-pop'),
    h('p', { class: 'muted' }, 'If you enter the population, the tool applies the finite population correction ', info('finite population correction'), '.'),
    button('Calculate sample size', calc, { id: 'ss-calc', class: 'primary' }),
    formError('ss-form'), box);
}

/* ---------- Margin of error ---------- */

function moeTab(ctx) {
  const box = resultBox('moe-result');
  const calc = () => attempt('moe-form', routes('moe'), () => {
    const confidence = Number(value('moe-conf'));
    const n = readNumber('moe-n', { label: 'Number of answers', integer: true, min: 1 });
    const p = readNumber('moe-p', { label: 'Share of “yes” answers', min: 0, max: 100, minExclusive: true, maxExclusive: true }) / 100;
    const population = readNumber('moe-pop', { label: 'Population', optional: true, integer: true, min: 1 });
    const m = marginOfError({ confidence, n, p, population });
    const blocks = [{
      heading: 'Margin of error',
      rows: [
        ['Margin of error (± percentage points)', m.value * 100, scaleChecked(m, 100)],
        ['Settings', `${n} answers, ${pct(confidence)} confidence, share ${pct(p)}, population ${popText(population)}`],
      ],
      note: `Your result is probably within ±${formatNumber(m.value * 100, { decimals: 1 })} percentage points of the true value.`,
    }];
    showBlocks(box, blocks);
    save(ctx, 'moe', blocks);
  });
  return h('div', { id: 'moe-form', class: 'form' },
    field({ id: 'moe-n', label: 'How many answers do you have (or plan to get)?', term: 'sample size', inputmode: 'numeric' }),
    confField('moe-conf'),
    field({ id: 'moe-p', label: 'Share of “yes” answers (%)', term: 'expected proportion', value: '50', hint: 'Keep 50 if you are not sure.' }),
    popField('moe-pop'),
    button('Calculate margin of error', calc, { id: 'moe-calc', class: 'primary' }),
    formError('moe-form'), box);
}

/* ---------- Confidence interval ---------- */

function ciTab(ctx) {
  const box = resultBox('ci-result');
  const kind = remembered('ci-kind', 'prop');
  const kindChanged = (k) => {
    document.getElementById('ci-prop').hidden = k !== 'prop';
    document.getElementById('ci-mean').hidden = k !== 'mean';
  };
  const calc = () => attempt('ci-form', routes('ci'), () => {
    const k = radioValue('ci-kind') || 'prop';
    const confidence = Number(value('ci-conf'));
    let blocks;
    if (k === 'prop') {
      const successes = readNumber('ci-x', { label: 'Number who said yes', integer: true, min: 0 });
      const n = readNumber('ci-n', { label: 'Number of answers', integer: true, min: 1 });
      const r = proportionCI({ successes, n, confidence });
      blocks = [{
        heading: `Confidence interval for a share (${pct(confidence)})`,
        rows: [
          ['Share in your sample (%)', r.estimate * 100],
          ['Lowest likely true share (%)', r.low.value * 100, scaleChecked(r.low, 100)],
          ['Highest likely true share (%)', r.high.value * 100, scaleChecked(r.high, 100)],
          ['Settings', `${successes} of ${n} answers`],
        ],
        note: 'Wilson method; it stays between 0 % and 100 % even for small samples.',
      }];
    } else {
      const mean = readNumber('ci-mean', { label: 'Average' });
      const sd = readNumber('ci-sd', { label: 'Standard deviation', min: 0 });
      const n = readNumber('ci-n', { label: 'Number of answers', integer: true, min: 2 });
      const r = meanCI({ mean, sd, n, confidence });
      blocks = [{
        heading: `Confidence interval for an average (${pct(confidence)})`,
        rows: [
          ['Average in your sample', mean],
          ['Lowest likely true average', r.low.value, r.low],
          ['Highest likely true average', r.high.value, r.high],
          ['Settings', `${n} answers, standard deviation ${formatNumber(sd)}`],
        ],
      }];
    }
    showBlocks(box, blocks);
    save(ctx, 'ci', blocks);
  });
  return h('div', { id: 'ci-form', class: 'form' },
    radios({ name: 'ci-kind', legend: 'What is your result?', value: 'prop', onchange: kindChanged, options: [
      { value: 'prop', label: 'A share (for example 60 of 200 said yes)' },
      { value: 'mean', label: 'An average (for example average age 41)' },
    ] }),
    h('div', { id: 'ci-prop', hidden: kind !== 'prop' },
      field({ id: 'ci-x', label: 'How many said “yes” (or chose this answer)?', inputmode: 'numeric' })),
    h('div', { id: 'ci-mean', hidden: kind !== 'mean' },
      field({ id: 'ci-mean', label: 'Average in your sample', term: 'mean' }),
      field({ id: 'ci-sd', label: 'Standard deviation in your sample', term: 'standard deviation' })),
    field({ id: 'ci-n', label: 'How many answers in total?', term: 'sample size', inputmode: 'numeric' }),
    confField('ci-conf'),
    button('Calculate the range', calc, { id: 'ci-calc', class: 'primary' }),
    h('p', { class: 'muted' }, 'The result is a confidence interval ', info('confidence interval'), '.'),
    formError('ci-form'), box);
}

/* ---------- Group sizes ---------- */

function groupsTab(ctx) {
  const box = resultBox('grp-result');
  const list = h('div', { class: 'group-list', id: 'grp-list' });
  const count = () => remembered('grp-count', 3);
  const drawRows = () => {
    const n = count();
    list.replaceChildren(...Array.from({ length: n }, (_, i) => h('div', { class: 'group-row' },
      field({ id: `grp-name-${i}`, label: `Group ${i + 1}: name`, value: `Group ${i + 1}`, inputmode: 'text' }),
      field({ id: `grp-size-${i}`, label: `Group ${i + 1}: number of people`, inputmode: 'numeric' }),
      n > 1 ? button('Remove', () => {
        for (let j = i; j < n - 1; j++) {
          remember(`grp-name-${j}`, value(`grp-name-${j + 1}`));
          remember(`grp-size-${j}`, value(`grp-size-${j + 1}`));
        }
        remember(`grp-name-${n - 1}`, `Group ${n}`); remember(`grp-size-${n - 1}`, '');
        remember('grp-count', n - 1); drawRows();
      }, { class: 'link', 'aria-label': `Remove group ${i + 1}` }) : null)));
  };
  drawRows();
  const calc = () => attempt('grp-form', routes('grp'), () => {
    const total = readNumber('grp-total', { label: 'Total sample size', integer: true, min: 1 });
    const method = radioValue('grp-method') || 'proportional';
    const groups = [];
    for (let i = 0; i < count(); i++) {
      const name = value(`grp-name-${i}`).trim() || `Group ${i + 1}`;
      const size = method === 'equal'
        ? readNumber(`grp-size-${i}`, { label: `Size of ${name}`, optional: true, min: 0, minExclusive: true })
        : readNumber(`grp-size-${i}`, { label: `Number of people in ${name}`, min: 0, minExclusive: true });
      groups.push({ name, size });
    }
    const r = allocate({ total, groups, method });
    const sum = r.allocations.reduce((s, a) => s + a.n, 0);
    const blocks = [...(r.warnings.length ? [{
      heading: '⚠ Some groups do not have enough people',
      note: r.warnings.join('\n'),
    }] : []), {
      heading: `Group sizes (${method === 'equal' ? 'equal' : 'proportional'} allocation)`,
      rows: [
        ...r.allocations.map((a) => [a.name, a.n, a.fits ? {
          value: a.n, check: a.exact, ok: r.check.withinOne,
          method: 'rounded group size', checkMethod: 'exact share (rounded value must be within 1)',
        } : {
          value: a.n, check: a.size, ok: false,
          method: 'people assigned to this group', checkMethod: 'people in the group (cannot be fewer than assigned)',
        }]),
        ['All groups together', sum, {
          value: sum, check: total, ok: r.check.sumOk,
          method: 'sum of the group sizes', checkMethod: 'requested total',
        }],
      ],
      note: 'Whole numbers are rounded so that the groups add up exactly to the total (largest remainder rounding).',
    }];
    showBlocks(box, blocks);
    save(ctx, 'groups', blocks);
  });
  return h('div', { id: 'grp-form', class: 'form' },
    field({ id: 'grp-total', label: 'Total number of people in your sample', term: 'sample size', inputmode: 'numeric', value: ctx.state.lastN ? String(ctx.state.lastN) : '' }),
    radios({ name: 'grp-method', legend: 'How should the sample be shared out?', term: 'stratified sample', value: 'proportional', options: [
      { value: 'proportional', label: 'In proportion to group size (bigger groups get more)' },
      { value: 'equal', label: 'The same number for every group' },
    ] }),
    h('p', { class: 'muted' }, 'Proportional ', info('proportional allocation'), ' · Equal ', info('equal allocation')),
    list,
    button('Add a group', () => { remember('grp-count', count() + 1); drawRows(); }, { id: 'grp-add', class: 'secondary' }),
    button('Calculate group sizes', calc, { id: 'grp-calc', class: 'primary' }),
    formError('grp-form'), box);
}

/* ---------- Response rate ---------- */

function responseTab(ctx) {
  const box = resultBox('rr-result');
  const calc = () => attempt('rr-form', routes('rr'), () => {
    const n = readNumber('rr-n', { label: 'Answers you need', integer: true, min: 1 });
    const rate = readNumber('rr-rate', { label: 'Expected response rate', min: 0, max: 100, minExclusive: true });
    const invite = adjustForResponse(n, rate / 100);
    const blocks = [{
      heading: 'People to invite',
      rows: [
        ['People to invite', invite],
        ['Settings', `${n} answers needed, ${formatNumber(rate)} % expected to answer`],
      ],
      note: 'Rounded up: inviting fewer would probably give too few answers.',
    }];
    showBlocks(box, blocks);
    save(ctx, 'response', blocks);
  });
  return h('div', { id: 'rr-form', class: 'form' },
    field({ id: 'rr-n', label: 'How many answers do you need?', term: 'sample size', inputmode: 'numeric', value: ctx.state.lastN ? String(ctx.state.lastN) : '', hint: 'Filled in from the Sample size tab if you used it.' }),
    field({ id: 'rr-rate', label: 'What share of invited people will answer? (%)', term: 'response rate', value: '30', hint: 'Online surveys often get 10–30 %.' }),
    button('Calculate invitations', calc, { id: 'rr-calc', class: 'primary' }),
    formError('rr-form'), box);
}

/* ---------- Advisor ---------- */

const METHOD_TERMS = ['census', 'simple random sample', 'stratified sample', 'cluster sample', 'convenience sample', 'existing records'];

function advisorTab(ctx) {
  const box = resultBox('adv-result');
  const calc = () => attempt('adv-form', [], () => {
    const answers = {};
    for (const q of QUESTIONS) {
      const v = radioValue(`adv-${q.id}`);
      if (v === null) throw new FieldError(`adv-${q.id}`, `Please answer: ${q.text}`);
      answers[q.id] = v;
    }
    const r = recommend(answers);
    const terms = METHOD_TERMS.filter((t) => r.title.toLowerCase().includes(t) || (t === 'existing records' && r.method === 'existing-records'));
    const blocks = [{
      heading: 'Recommended way to collect data',
      rows: [
        ['Recommendation', r.title],
        ['Why', r.why],
        ...r.warnings.map((w) => ['Watch out', w]),
        ...QUESTIONS.map((q) => [q.text, q.options.find((o) => o.value === answers[q.id]).label]),
      ],
    }];
    box.replaceChildren(
      h('div', { class: 'recommend' },
        h('h3', {}, r.title, ...terms.map((t) => [' ', info(t)])),
        h('p', {}, r.why),
        r.warnings.length ? h('ul', { class: 'warnings' }, r.warnings.map((w) => h('li', {}, `⚠ ${w}`))) : null));
    save(ctx, 'advisor', blocks);
  });
  return h('div', { id: 'adv-form', class: 'form' },
    h('p', {}, 'Answer five short questions to get a suggestion for how to find the people (or records) for your study.'),
    QUESTIONS.map((q) => radios({ name: `adv-${q.id}`, legend: q.text, options: q.options, value: null })),
    button('Get a recommendation', calc, { id: 'adv-calc', class: 'primary' }),
    formError('adv-form'), box);
}

const BUILD = { sample: sampleTab, moe: moeTab, ci: ciTab, groups: groupsTab, response: responseTab, advisor: advisorTab };

export function render(ctx) {
  const active = remembered('plan-tab', 'sample');
  const panels = {};
  const tabs = TABS.map((t) => h('button', {
    type: 'button', role: 'tab', id: `tab-${t.id}`, 'aria-controls': `panel-${t.id}`,
    'aria-selected': String(t.id === active), tabindex: t.id === active ? '0' : '-1',
    onclick: () => select(t.id, true),
  }, t.label));
  function select(id, focus) {
    remember('plan-tab', id);
    tabs.forEach((b) => {
      const on = b.id === `tab-${id}`;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== id; });
  }
  const list = h('div', { role: 'tablist', 'aria-label': 'Planning calculators', class: 'tabs' }, tabs);
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const next = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : null;
    if (next !== null) { e.preventDefault(); select(TABS[next].id, true); }
  });
  for (const t of TABS) {
    panels[t.id] = h('div', { role: 'tabpanel', id: `panel-${t.id}`, 'aria-labelledby': `tab-${t.id}`, hidden: t.id !== active, class: 'card' },
      BUILD[t.id](ctx));
    const old = ctx.state.planResults[t.id];
    if (old && t.id !== 'advisor') showBlocks(panels[t.id].querySelector('.result'), old);
    if (old && t.id === 'advisor') {
      const res = panels[t.id].querySelector('.result');
      res.append(h('p', { class: 'muted' }, `Last recommendation: ${old[0].rows[0][1]}`));
    }
  }
  return h('div', {}, topicBanner(ctx), list, ...Object.values(panels));
}

export function section(ctx) {
  const blocks = TABS.flatMap((t) => ctx.state.planResults[t.id] || []);
  return {
    title: '1 · Plan your study',
    blocks: blocks.length ? blocks : [{ heading: 'No calculations yet', note: 'Nothing was calculated in the Plan step.' }],
  };
}

export function status(ctx) {
  return Object.keys(ctx.state.planResults).length ? 'done' : 'empty';
}
