// Developer tool: checks every catalogue link on the internet. Not used by the app or by tests.
// Usage: npm run check-links [-- --write]
import { writeFileSync } from 'node:fs';
import { CATALOGUE, VERIFIED } from '../src/catalogue/index.js';
import { classify, allLinks, updatedVerified, renderVerified } from './link-rules.mjs';

const write = process.argv.includes('--write');
const links = allLinks(CATALOGUE);
const LABEL = { ok: 'OK', failed: 'FAILED', manual: 'CHECK BY HAND' };

async function check({ url }) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
      headers: { 'User-Agent': 'data-analysis-tool-link-checker' },
    });
    res.body?.cancel().catch(() => {});
    return classify({ status: res.status, startUrl: url, finalUrl: res.url });
  } catch (e) {
    return classify({ error: e?.cause?.code || e?.name || String(e), startUrl: url });
  }
}

const results = new Array(links.length);
let next = 0;
async function worker() {
  while (next < links.length) {
    const i = next++;
    const result = await check(links[i]);
    results[i] = { url: links[i].url, result };
    console.log(`${LABEL[result].padEnd(13)}  ${links[i].url}  (${links[i].topicIds.join(', ')})`);
  }
}
await Promise.all(Array.from({ length: Math.min(4, links.length) }, worker));

const count = (r) => results.filter((x) => x.result === r).length;
console.log(`\n${links.length} links checked: ${count('ok')} ok, ${count('manual')} to check by hand, ${count('failed')} failed.`);

if (write) {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  writeFileSync(new URL('../src/catalogue/verified.js', import.meta.url), renderVerified(updatedVerified(VERIFIED, results, today)));
  console.log('Updated src/catalogue/verified.js');
}
process.exit(count('failed') > 0 ? 1 : 0);
