// Developer tool: checks every catalogue link on the internet. Not used by the app or by tests.
// Usage: npm run check-links [-- --write]
import { writeFileSync } from 'node:fs';
import { CATALOGUE, VERIFIED } from '../src/catalogue/index.js';
import { localDateString } from '../src/topics.js';
import { classify, eurostatApiUrl, isManualOnly, allLinks, updatedVerified, renderVerified } from './link-rules.mjs';

const write = process.argv.includes('--write');
const links = allLinks(CATALOGUE);
const LABEL = { ok: 'OK', failed: 'FAILED', manual: 'CHECK BY HAND' };

async function fetchOne(url) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
      headers: { 'User-Agent': 'data-analysis-tool-link-checker' },
    });
    res.body?.cancel().catch(() => {});
    return { result: classify({ status: res.status, startUrl: url, finalUrl: res.url }), why: `HTTP ${res.status}${new URL(res.url).hostname !== new URL(url).hostname ? ` (ended at ${res.url})` : ''}` };
  } catch (e) {
    const why = e?.cause?.code || e?.name || String(e);
    return { result: classify({ error: why, startUrl: url }), why };
  }
}

/** Returns { result, why }. Eurostat links are also checked through the data API, because the Data Browser page answers 200 for any code. */
async function check({ url }) {
  if (isManualOnly(url)) return { result: 'manual', why: 'JavaScript page: open it and confirm the dataset exists' };
  const page = await fetchOne(url);
  const api = eurostatApiUrl(url);
  if (!api || page.result !== 'ok') return page;
  const data = await fetchOne(api);
  return data.result === 'ok' ? page : { result: 'failed', why: data.why.startsWith('HTTP') ? `Eurostat API: dataset not found (${data.why})` : `Eurostat API: ${data.why}` };
}

const results = new Array(links.length);
let next = 0;
async function worker() {
  while (next < links.length) {
    const i = next++;
    const { result, why } = await check(links[i]);
    results[i] = { url: links[i].url, result };
    console.log(`${LABEL[result].padEnd(13)}  ${links[i].url}  (${links[i].topicIds.join(', ')})${result === 'ok' ? '' : `  [${why}]`}`);
  }
}
await Promise.all(Array.from({ length: Math.min(4, links.length) }, worker));

const count = (r) => results.filter((x) => x.result === r).length;
console.log(`\n${links.length} links checked: ${count('ok')} ok, ${count('manual')} to check by hand, ${count('failed')} failed.`);

if (write) {
  const today = localDateString();
  writeFileSync(new URL('../src/catalogue/verified.js', import.meta.url), renderVerified(updatedVerified(VERIFIED, results, today)));
  console.log('Updated src/catalogue/verified.js');
}
process.exit(count('failed') > 0 ? 1 : 0);
