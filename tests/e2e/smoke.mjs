// End-to-end smoke test in a real browser (Firefox via Playwright). Run: npm run e2e
// Not part of `npm test`. Serves the folder on 127.0.0.1 only.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
import { firefox } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const shots = path.join(root, 'tests/e2e/screenshots');
const fixture = path.join(root, 'tests/fixtures/sample-survey.csv');
mkdirSync(shots, { recursive: true });

const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = await freePort();
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
const base = `http://127.0.0.1:${port}/`;
for (let i = 0; i < 50; i++) {
  const ok = await fetch(base).then(() => true, () => false);
  if (ok) break;
  await new Promise((r) => setTimeout(r, 100));
}

const problems = [];
const offsite = [];
let passed = 0;
const step = async (name, fn) => {
  try { await fn(); passed++; console.log(`ok   ${name}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`FAIL ${name}\n     ${e.message.split('\n')[0]}`); }
};

const browser = await firefox.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
const watch = (p) => {
  p.on('console', (m) => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`); });
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('blob:') && !u.startsWith('data:') && !u.startsWith('about:')) offsite.push(u); });
};
context.on('page', watch);
const page = await context.newPage();
const shot = (name) => page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
const text = (sel) => page.locator(sel).innerText();
const missingTerms = () => page.evaluate(async () => {
  const m = await import('/src/help.js');
  return [...document.querySelectorAll('[data-term]')].map((b) => b.dataset.term).filter((t) => m.explain(t) === 'No explanation yet.');
});
const go = async (id) => {
  await page.click(`#nav-${id}`); await page.waitForSelector('#step-title');
  const t = await page.locator('main').innerText();
  assert.ok(!/^(null|undefined|\[object Object\])$/m.test(t), `stray "null/undefined" text on ${id}`);
};

await page.goto(base);
await page.waitForFunction(() => window.__appStarted === true);

// ---- Topic step (opens first) ----
const bannerOf = () => page.locator('#topic-banner').count();
const fullReportHtml = async () => {
  await go('report');
  const [popup] = await Promise.all([context.waitForEvent('page'), page.click('#report-open')]);
  await popup.waitForLoadState();
  const html = await popup.content();
  await popup.close();
  return html;
};
await step('Topic: no topic chosen → 7 areas, no banner in Plan, no section in the report', async () => {
  assert.equal(await page.locator('#area-list button').count(), 7);
  assert.match(await text('#nav-topic'), /optional/);
  await go('plan');
  assert.equal(await bannerOf(), 0);
  assert.ok(!(await fullReportHtml()).includes('Topic and question'));
  await go('topic');
});
await step('Topic: search finds topics, "No topics match" for nonsense, never errors', async () => {
  await page.fill('#topic-search', 'LEBEN');
  assert.ok(await page.locator('#topic-list .topic-btn').count() >= 1);
  await page.fill('#topic-search', 'zzzz');
  assert.match(await text('#topic-none'), /No topics match/);
  await page.fill('#topic-search', 'über');
  await page.fill('#topic-search', 'Gesundheit');
  assert.ok(await page.locator('#topic-none, #topic-status').first().isVisible());
  await page.fill('#topic-search', 'income');
  assert.ok(await page.locator('#topic-list .topic-btn').count() >= 1);
  const hint = await text('#topic-search-hint');
  assert.ok(!/Wohnen/.test(hint));
  for (const w of hint.match(/"([^"]+)"/g).map((x) => x.slice(1, -1))) {
    await page.fill('#topic-search', w);
    assert.ok(await page.locator('#topic-list .topic-btn').count() >= 1, `hint word "${w}" finds topics`);
  }
  await page.fill('#topic-search', '');
});
await step('Topic: card shows 2–3 safe source links; "Plan my own survey" opens Plan with defaults and banner', async () => {
  await page.click('#area-list button >> nth=0');
  await page.click('#topic-list .topic-btn >> nth=0');
  const links = page.locator('#topic-card .sources a');
  const n = await links.count();
  assert.ok(n >= 2 && n <= 3, `sources: ${n}`);
  for (let i = 0; i < n; i++) {
    assert.equal(await links.nth(i).getAttribute('target'), '_blank');
    assert.match(await links.nth(i).getAttribute('rel'), /noopener/);
    assert.match(await links.nth(i).getAttribute('href'), /^https:/);
  }
  assert.match(await text('#topic-card'), /Last checked/);
  assert.match(await text('#topic-card .sources'), /Format: /);
  assert.match(await page.locator('#topic-card').innerText(), /Research question/);
  assert.equal(await page.evaluate(() => document.activeElement.closest('#topic-card') ? 'card' : document.activeElement.id), 'card', 'focus moves to the card when a topic is picked');
  assert.deepEqual(await missingTerms(), []);
  await shot('0-topic');
  await page.click('#plan-survey');
  await page.waitForSelector('#step-title');
  assert.match(await text('#step-title'), /Plan your study/);
  assert.equal(await page.getAttribute('#tab-sample', 'aria-selected'), 'true');
  assert.equal(await page.inputValue('#ss-margin'), '5');
  assert.equal(await page.inputValue('#ss-p'), '50');
  assert.ok(await page.isVisible('#topic-banner'));
  assert.match(await text('#topic-banner'), /Your topic:/);
  assert.match(await text('#topic-banner'), /Suggested:/);
  await shot('0-plan-banner');
});
await go('plan');

await step('Plan: sample size with defaults is 385, checked', async () => {
  await page.click('#ss-calc');
  const t = await text('#ss-result');
  assert.match(t, /People you need to ask\s+385/);
  assert.match(t, /✓ checked/);
  assert.ok(!t.includes('⚠'));
});
await step('Plan: bad input shows an inline error next to the field', async () => {
  await page.fill('#ss-margin', 'abc');
  await page.click('#ss-calc');
  assert.match(await text('#ss-margin-err'), /not a number/);
  await page.fill('#ss-margin', '0,001');
  await page.click('#ss-calc');
  assert.match(await text('#ss-margin-err'), /at least 0.0001/);
  await page.fill('#ss-margin', '5');
  await page.click('#ss-calc');
  assert.equal((await text('#ss-margin-err')).trim(), '');
});
await step('Plan: "i" button opens the glossary popover', async () => {
  await page.click('#ss-form button.info[data-term="margin of error"]');
  assert.ok(await page.isVisible('#popover'));
  assert.match(await text('#popover-text'), /±5%/);
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('#popover')));
});
await step('Plan: margin of error, CI, groups, response rate, advisor', async () => {
  await page.click('#tab-moe'); await page.fill('#moe-n', '385'); await page.click('#moe-calc');
  assert.match(await text('#moe-result'), /4\.99\d*\s/);
  await page.click('#tab-ci'); await page.fill('#ci-x', '60'); await page.fill('#ci-n', '200'); await page.click('#ci-calc');
  assert.match(await text('#ci-result'), /Lowest likely true share \(%\)\s+24\.0\d*/);
  await page.click('#tab-groups');
  await page.fill('#grp-size-0', '500'); await page.fill('#grp-size-1', '300'); await page.fill('#grp-size-2', '200');
  await page.click('#grp-calc');
  const g = await text('#grp-result');
  assert.match(g, /Group 1\s+193/); assert.match(g, /All groups together\s+385/);
  assert.ok(!g.includes('⚠'), 'no warning for a feasible allocation');
  await page.click('#tab-response'); await page.click('#rr-calc');
  assert.match(await text('#rr-result'), /People to invite\s+1284/);
  await page.click('#tab-advisor');
  await page.click('#adv-calc');
  assert.match(await text('#adv-hasList-err'), /Please answer/);
  for (const [q, v] of [['hasList', 'yes'], ['size', 'large'], ['subgroups', 'yes'], ['spread', 'no'], ['existingData', 'no']]) await page.check(`#adv-${q}-${v}`);
  await page.click('#adv-calc');
  assert.match(await text('#adv-result'), /stratified sample/);
  assert.ok(await page.isVisible('#adv-result button.info[data-term="stratified sample"]'));
  assert.deepEqual(await missingTerms(), []);
  await page.click('#tab-sample');
  await shot('1-plan');
});
await step('Plan: export this section opens a window and offers a download', async () => {
  const [popup] = await Promise.all([context.waitForEvent('page'), page.click('#export-btn')]);
  await popup.waitForLoadState();
  assert.match(await popup.content(), /1 · Plan your study/);
  await popup.close();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-plan a.download')]);
  assert.equal(dl.suggestedFilename(), 'plan-section.html');
});

await step('Collect: load the CSV fixture through the file picker', async () => {
  await go('collect');
  await page.setInputFiles('#file', fixture);
  await page.waitForSelector('#collect-preview');
  assert.match(await page.locator('.summary').innerText(), /60 rows and 6 columns/);
  assert.match(await text('#load-warnings'), /ca\. 40/);
  const head = await page.locator('#collect-preview thead').innerText();
  for (const c of ['Alter', 'Geschlecht', 'Zufriedenheit', 'Einkommen', 'E-Mail', 'Region']) assert.ok(head.includes(c), c);
  assert.equal(await page.locator('#collect-preview tbody tr').count(), 50);
  assert.match(await page.locator('#collect-preview tbody tr').first().innerText(), /3686\.75/);
  assert.equal(await page.inputValue('#type-3'), 'number');
  assert.deepEqual(await missingTerms(), []);
  await shot('2-collect');
});

await step('Plan: equal allocation warns when a group is too small', async () => {
  await go('plan');
  await page.click('#tab-groups');
  await page.check('#grp-method-equal');
  await page.fill('#grp-size-0', '10'); await page.fill('#grp-size-1', '1000'); await page.fill('#grp-size-2', '1000');
  await page.click('#grp-calc');
  const g = await text('#grp-result');
  assert.match(g, /Some groups do not have enough people/);
  assert.match(g, /Group "Group 1" only has 10 people but 12[89] were assigned/);
  assert.match(g, /Group 1\s+12[89]\s+⚠/);
  await page.check('#grp-method-proportional');
  await page.fill('#grp-size-0', '500'); await page.fill('#grp-size-1', '300'); await page.fill('#grp-size-2', '200');
  await page.click('#grp-calc');
  assert.ok(!(await text('#grp-result')).includes('⚠'));
  await shot('1-plan-groups');
});

await step('Clean: duplicate, privacy and outlier are found', async () => {
  await go('clean');
  assert.match(await text('#dup-finding'), /1 row that repeats/);
  assert.match(await text('#priv-list'), /E-Mail/);
  assert.match(await text('#out-finding'), /250000/);
  assert.match(await text('#sg-finding'), /divers \(2\)/);
  assert.deepEqual(await missingTerms(), []);
  await shot('3-clean-before');
});
await step('Clean: fixes, change log and undo', async () => {
  await page.click('#dup-fix');
  assert.match(await text('#dup-finding'), /No duplicate rows/);
  await page.click('#mask-4');
  assert.match(await text('#priv-list'), /is masked/);
  await page.click('#undo');
  assert.match(await text('#priv-list'), /E-Mail/);
  await page.click('#drop-4');
  await page.click('#nn-fix-0');
  await page.click('#tidy-fix');
  const log = await page.locator('.changelog ol').innerText();
  assert.match(log, /removed 1 duplicate row/); assert.match(log, /removed column “E-Mail”/);
  assert.equal(await page.locator('.changelog li').count(), 4);
  await shot('3-clean-after');
});
await step('Clean: any column can be masked or removed by hand', async () => {
  await page.selectOption('#priv-any-col', 'Geschlecht');
  await page.click('#priv-any-mask');
  assert.match(await page.locator('.changelog ol').innerText(), /masked personal data in “Geschlecht”/);
  await page.click('#undo');
  await page.selectOption('#priv-any-col', 'Region');
  await page.click('#priv-any-drop');
  assert.match(await page.locator('.changelog ol').innerText(), /removed column “Region”/);
  await page.click('#undo');
  assert.equal(await page.locator('.changelog li').count(), 4);
});

await step('Process: rename one column', async () => {
  await go('process');
  await page.selectOption('#ren-col', 'Zufriedenheit');
  await page.fill('#ren-to', 'Satisfaction');
  await page.click('#ren-go');
  assert.match(await page.locator('main').innerText(), /Satisfaction \(numbers\)/);
  await page.fill('#der-name', 'Altersgruppe');
  await page.selectOption('#der-a', 'Alter');
  await page.fill('#der-bins', '18 30 50 65');
  await page.click('#der-go');
  assert.match(await page.locator('main').innerText(), /Altersgruppe \(text\)/);
  assert.equal(await page.inputValue('#der-name'), '', 'name field cleared after success');
  await page.selectOption('#rec-col', 'Geschlecht');
  await page.fill('#rec-0', 'typed for Geschlecht');
  await page.fill('#rec-1', 'also typed');
  await page.selectOption('#rec-col', 'Region');
  assert.match(await page.locator('#rec-form').innerText(), /“Süd” becomes/);
  for (const box of await page.locator('#rec-form .recode-grid input').all()) assert.equal(await box.inputValue(), '', 'recode boxes are empty after switching column');
  await page.fill('#rec-2', 'Sued');
  await page.click('#rec-go');
  assert.match(await page.locator('.changelog').innerText(), /recoded 1 value\(s\) in “Region”/);
  await page.selectOption('#flt-col', 'Alter'); await page.selectOption('#flt-op', '>='); await page.fill('#flt-value', 'abc');
  await page.click('#flt-go');
  assert.match(await text('#flt-value-err'), /not a number/);
  assert.deepEqual(await missingTerms(), []);
  await shot('4-process');
});

await step('Analyse: describe, frequencies with chart, crosstab, group means', async () => {
  await go('analyse');
  await page.selectOption('#an-col', 'Einkommen');
  await page.click('#an-describe');
  let r = await text('#an-results');
  assert.match(r, /Summary of “Einkommen”/); assert.match(r, /Average \(mean\)/); assert.match(r, /✓ checked/);
  await page.selectOption('#an-col', 'Region');
  await page.click('#an-freq');
  assert.ok(await page.locator('#an-results svg[role=img]').count() >= 1);
  r = await text('#an-results');
  assert.match(r, /Answers in “Region”/); assert.match(r, /Percentages add up to\s+100/);
  assert.ok(!/nord/.test(r), 'tidy text merged “nord” into “Nord”');
  await page.selectOption('#an-a', 'Geschlecht'); await page.selectOption('#an-b', 'Region');
  await page.click('#an-cross');
  assert.match(await text('#an-results'), /People counted in the table\s+59/);
  assert.match(await text('#an-results'), /row percentages/);
  assert.match(await text('#an-results'), /Row total \(%\)/);
  assert.equal(await page.locator('#an-results .grid td .badge.ok.mini').count() >= 3, true);
  await page.selectOption('#an-g', 'Geschlecht'); await page.selectOption('#an-v', 'Alter');
  await page.click('#an-means');
  r = await text('#an-results');
  assert.match(r, /Average “Alter” by “Geschlecht”/); assert.match(r, /Small groups/);
  assert.ok(!r.includes('⚠ check disagrees'));
  assert.deepEqual(await missingTerms(), []);
  await shot('5-analyse');
});

await step('Report: full report has all six section titles', async () => {
  await go('report');
  await page.fill('#notes', 'Most people are satisfied.\nIncome outlier kept.');
  const [popup] = await Promise.all([context.waitForEvent('page'), page.click('#report-open')]);
  await popup.waitForLoadState();
  const html = await popup.content();
  for (const t of ['1 · Plan your study', '2 · Collect your data', '3 · Clean your data', '4 · Process your data', '5 · Analyse your data', '6 · Report: notes and conclusions'])
    assert.ok(html.includes(t), t);
  assert.ok(html.includes('Most people are satisfied.'));
  assert.ok(html.includes('<svg'));
  assert.ok(!/<script/i.test(html));
  await popup.screenshot({ path: path.join(shots, '6-full-report.png'), fullPage: true });
  await popup.close();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#full-export a.download')]);
  assert.equal(dl.suggestedFilename(), 'full-report.html');
  const frame = page.frameLocator('#report-preview');
  assert.match(await frame.locator('body').innerText(), /How to read this report/);
  await shot('6-report');
});

const meanOf = async () => (/Average \(mean\)\s+([\d.]+)/.exec(await text('#an-results')) || [])[1];
await step('Analyse results are recalculated after the data changes (no stale numbers)', async () => {
  await go('analyse');
  const before = await meanOf();
  assert.equal(before, '7503.658');
  await go('clean');
  await page.selectOption('#out-col', 'Einkommen');
  await page.click('#out-fix');
  await go('analyse');
  const after = await meanOf();
  assert.ok(after && after !== before, `mean should change, was ${before}, now ${after}`);
  assert.match(await text('#an-results'), /Largest\s+[\d.]+/);
  assert.ok(!(await text('#an-results')).includes('250000'));
  await go('report');
  const [popup] = await Promise.all([context.waitForEvent('page'), page.click('#report-open')]);
  await popup.waitForLoadState();
  const html = await popup.content();
  assert.ok(html.includes(after), 'full report shows the new mean');
  assert.ok(!html.includes(before), 'full report no longer shows the old mean');
  await popup.close();
  // a renamed column cannot be recalculated: plain message on screen, skipped (with a note) in the export
  await go('process');
  await page.selectOption('#ren-col', 'Einkommen'); await page.fill('#ren-to', 'Income'); await page.click('#ren-go');
  await go('analyse');
  assert.match(await text('#an-results'), /can't be recalculated because the column “Einkommen” no longer exists – run it again/);
  await shot('5-analyse-stale');
  const [p2] = await Promise.all([context.waitForEvent('page'), page.click('#export-btn')]);
  await p2.waitForLoadState();
  const sec = await p2.content();
  assert.ok(sec.includes('Skipped:') && sec.includes('no longer exists'));
  assert.ok(!sec.includes('Summary of “Einkommen”'));
  await p2.close();
  await page.click('#nav-process'); await page.click('#undo');
  await go('analyse');
  assert.match(await text('#an-results'), /Summary of “Einkommen”/);
});

let firstBanner = '';
await step('Topic: Analyse shows the banner; changing the topic changes only the banner', async () => {
  await go('analyse');
  assert.ok(await page.isVisible('#topic-banner'));
  firstBanner = await text('#topic-banner');
  const resultsBefore = await page.locator('#an-results > *').count();
  assert.ok(resultsBefore >= 1);
  await page.click('#topic-banner button');
  await page.waitForSelector('#topic-list');
  await page.click('#topic-list .topic-btn >> nth=1');
  await page.click('#use-topic');
  await go('analyse');
  const second = await text('#topic-banner');
  assert.notEqual(second, firstBanner);
  assert.equal(await page.locator('#an-results > *').count(), resultsBefore, 'analyses untouched');
  await shot('5-analyse-banner');
});
await step('Topic: report has "Topic and question" first; clearing removes banner and section', async () => {
  const html = await fullReportHtml();
  const i = html.indexOf('Topic and question');
  assert.ok(i >= 0 && i < html.indexOf('1 · Plan your study'), 'Topic section comes first');
  await go('topic');
  await page.click('#clear-topic');
  await go('plan');
  assert.equal(await bannerOf(), 0);
  await go('analyse');
  assert.equal(await bannerOf(), 0);
  assert.ok(!(await fullReportHtml()).includes('Topic and question'));
});

await step('Navigation status dots', async () => {
  const t = await page.locator('#steps').innerText();
  assert.match(t, /1\. Plan\s+\(done\)/); assert.match(t, /6\. Report\s+\(done\)/);
});

await step('Narrow window (420×800) still works', async () => {
  await page.setViewportSize({ width: 420, height: 800 });
  await go('plan');
  await shot('7-narrow-plan');
  await go('analyse');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const wide = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest('.table-wrap')).slice(0, 5).map((e) => `${e.tagName}.${e.className}#${e.id} ${Math.round(e.getBoundingClientRect().right)}`));
  assert.ok(overflow <= 1, `page scrolls sideways by ${overflow}px: ${wide.join(' | ')}`);
  await shot('7-narrow-analyse');
  await page.setViewportSize({ width: 1280, height: 800 });
});

await step('Keyboard: Tab reaches the step buttons and focus is visible', async () => {
  await page.goto(base);
  await page.waitForFunction(() => window.__appStarted === true);
  await page.keyboard.press('Tab'); // skip link
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement.id || document.activeElement.className);
  assert.ok(/info|nav-plan/.test(focused), focused);
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert.notEqual(outline, 'none');
});

await step('Excel file loads (xlsx written by the vendored SheetJS)', async () => {
  const buf = await page.evaluate(() => {
    const ws = window.XLSX.utils.aoa_to_sheet([['Name', 'Größe'], ['a', 1.5], ['b', 2]]);
    const wb = window.XLSX.utils.book_new(); window.XLSX.utils.book_append_sheet(wb, ws, 'S');
    return Array.from(new Uint8Array(window.XLSX.write(wb, { type: 'array', bookType: 'xlsx' })));
  });
  await go('collect');
  await page.setInputFiles('#file', { name: 'test.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(buf) });
  await page.waitForSelector('#collect-preview');
  assert.match(await page.locator('.summary').innerText(), /2 rows and 2 columns/);
  assert.match(await page.locator('#collect-preview thead').innerText(), /Größe/);
});

let fileMode = 'not tried';
await step('file:// opening shows either the app or the start-script notice', async () => {
  const p2 = await context.newPage();
  p2.removeAllListeners('console');
  await p2.goto(pathToFileURL(path.join(root, 'index.html')).href);
  await p2.waitForTimeout(1500);
  const started = await p2.evaluate(() => window.__appStarted === true);
  const notice = await p2.isVisible('#module-notice');
  fileMode = started ? 'app started' : notice ? 'notice shown' : 'blank';
  await p2.screenshot({ path: path.join(shots, '8-file-url.png') });
  assert.ok(started || notice, 'neither app nor notice visible');
  await p2.close();
});

await browser.close();
server.kill();

const consoleProblems = problems.filter((p) => p.startsWith('console') || p.startsWith('page error'));
console.log(`\nfile:// result: ${fileMode}`);
console.log(`network requests outside 127.0.0.1: ${offsite.length ? offsite.join(', ') : 'none'}`);
console.log(`screenshots: ${shots}`);
console.log(`${passed} steps passed, ${problems.length - consoleProblems.length} failed, ${consoleProblems.length} console/page errors`);
for (const p of problems) console.log(`  - ${p}`);
process.exit(problems.length || offsite.length ? 1 : 0);
