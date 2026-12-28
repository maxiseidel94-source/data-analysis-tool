// Compares src/planning.js headline values with SciPy (scripts/make_reference.py --planning).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as P from '../src/planning.js';

const here = path.dirname(fileURLToPath(import.meta.url));
let ref;
try {
  ref = JSON.parse(execFileSync('python3', [path.join(here, 'make_reference.py'), '--planning'], { encoding: 'utf8' }));
} catch (e) {
  console.error('Could not run python3 with SciPy: ' + e.message); process.exit(2);
}
const sp = (o) => P.sampleSizeProportion(o).n;
const ci = (x, n) => P.proportionCI({ successes: x, n });
const mci = P.meanCI({ mean: 50, sd: 10, n: 25 });
const cases = [
  ['n_prop_95_5_none', sp({}), true],
  ['n_prop_95_5_N1000', sp({ population: 1000 }), true],
  ['n_prop_95_5_N10000', sp({ population: 10000 }), true],
  ['n_prop_95_5_N50', sp({ population: 50 }), true],
  ['n_prop_99_3_none', sp({ confidence: 0.99, margin: 0.03 }), true],
  ['n_mean_95_m2_sd10', P.sampleSizeMean({ margin: 2, sd: 10 }).n, true],
  ['moe_95_n385', P.marginOfError({ n: 385 }).value, false],
  ['adjust_385_0.4', P.adjustForResponse(385, 0.4), true],
  ['wilson_45_100_low', ci(45, 100).low.value, false], ['wilson_45_100_high', ci(45, 100).high.value, false],
  ['wilson_0_20_low', ci(0, 20).low.value, false], ['wilson_0_20_high', ci(0, 20).high.value, false],
  ['wilson_20_20_low', ci(20, 20).low.value, false], ['wilson_20_20_high', ci(20, 20).high.value, false],
  ['meanci_50_10_25_low', mci.low.value, false], ['meanci_50_10_25_high', mci.high.value, false],
];
let bad = 0;
console.log('case'.padEnd(24) + 'JS'.padEnd(22) + 'SciPy'.padEnd(22) + 'result');
for (const [k, js, exact] of cases) {
  const py = ref[k];
  const ok = py !== undefined && (exact ? js === py : Math.abs(js - py) <= 1e-9);
  if (!ok) bad++;
  console.log(k.padEnd(24) + String(js).padEnd(22) + String(py).padEnd(22) + (ok ? 'PASS' : 'FAIL'));
}
console.log(bad ? `${bad} MISMATCH(ES)` : `All ${cases.length} values agree`);
process.exit(bad ? 1 : 0);
