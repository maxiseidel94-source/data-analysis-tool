import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { parseCSV, toNumber, detectType, fromRows, fromWorkbook } from '../src/dataset.js';

const XLSX = createRequire(import.meta.url)('../vendor/xlsx.full.min.js');

test('parseCSV quotes, escaped quotes, newline in quotes, CRLF', () => {
  assert.deepEqual(parseCSV('a,b\r\n"x, y","he said ""hi"""\r\n"l1\nl2",z\r\n'),
    [['a', 'b'], ['x, y', 'he said "hi"'], ['l1\nl2', 'z']]);
});
test('parses European CSV', () => {
  const ds = fromRows(parseCSV('a;b\n1,5;2\n'));
  assert.deepEqual(ds.columns, ['a', 'b']);
  assert.equal(ds.rows[0].a, 1.5);
  assert.equal(ds.rows[0].b, 2);
  assert.equal(ds.types.a, 'number');
});
test('parses tab-delimited and ignores delimiters inside quotes when detecting', () => {
  assert.deepEqual(parseCSV('a\tb\n1\t2'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(parseCSV('"a;b;c",d\n1,2'), [['a;b;c', 'd'], ['1', '2']]);
});
test('strips BOM', () => {
  const t = parseCSV('\uFEFFAlter;Größe\n30;1,80\n');
  assert.deepEqual(t[0], ['Alter', 'Größe']);
  assert.equal(fromRows(t).rows[0]['Größe'], 1.8);
});
test('toNumber', () => {
  assert.equal(toNumber('1.5'), 1.5);
  assert.equal(toNumber('1,5'), 1.5);
  assert.equal(toNumber('1.234,5'), 1234.5);
  assert.equal(toNumber('1,234.5'), 1234.5);
  assert.equal(toNumber('1,234'), 1.234);
  assert.equal(toNumber('-3'), -3);
  assert.equal(toNumber('45%'), 45);
  assert.equal(toNumber(' 7 '), 7);
  for (const m of ['', 'n/a', 'na', '-', '.', 'NA', 'N/A', 'null']) assert.equal(toNumber(m), null, m);
  for (const bad of ['abc', '1.2.3', '12abc']) assert.ok(Number.isNaN(toNumber(bad)), bad);
});
test('detectType', () => {
  assert.equal(detectType(['1', '2', 'n/a']), 'number');
  assert.equal(detectType(['1', '-', '', '3,5']), 'number');
  assert.equal(detectType(['a', 'b', '1']), 'text');
  assert.equal(detectType(['2024-01-31', '2024-02-01', '']), 'date');
  assert.equal(detectType(['31.01.2024', '01.02.2024']), 'date');
  assert.equal(detectType(['', 'n/a']), 'text');
  const nine = Array(9).fill('1').concat(['x']);
  assert.equal(detectType(nine), 'number');
  assert.equal(detectType(Array(8).fill('1').concat(['x', 'y'])), 'text');
});
test('missing tokens in numeric column become null, not 0', () => {
  const ds = fromRows(parseCSV('v;w\n1;x\nn/a;x\n-;x\n;x\n3;x\n'));
  assert.deepEqual(ds.rows.map(r => r.v), [1, null, null, null, 3]);
});
test('empty input and header-only', () => {
  const e = fromRows(parseCSV(''));
  assert.deepEqual(e, { columns: [], rows: [], types: {} });
  const h = fromRows(parseCSV('a;b\n'));
  assert.deepEqual(h.columns, ['a', 'b']);
  assert.equal(h.rows.length, 0);
});
test('blank and duplicate headers', () => {
  const ds = fromRows([['x', '', 'x', 'x'], ['1', '2', '3', '4']]);
  assert.deepEqual(ds.columns, ['x', 'Column 2', 'x (2)', 'x (3)']);
  assert.equal(ds.rows[0]['x (2)'], 3);
});
test('text columns keep strings, missing -> null; date keeps strings; short rows padded', () => {
  const ds = fromRows([['n', 'd'], ['Anna', '2024-01-01'], ['', '2024-02-01'], ['Bo']]);
  assert.deepEqual(ds.rows.map(r => r.n), ['Anna', null, 'Bo']);
  assert.equal(ds.types.d, 'date');
  assert.deepEqual(ds.rows.map(r => r.d), ['2024-01-01', '2024-02-01', null]);
});
test('fromWorkbook', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Name', 'Score'], ['A', 1.5], ['B', 'n/a'], ['C', 3]]), 'S1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const ds = fromWorkbook(XLSX, buf);
  assert.deepEqual(ds.columns, ['Name', 'Score']);
  assert.deepEqual(ds.rows.map(r => r.Score), [1.5, null, 3]);
  assert.equal(ds.types.Score, 'number');
});

import { parseCSVReport } from '../src/dataset.js';
test('mid-field quote is literal and does not swallow rows', () => {
  assert.deepEqual(parseCSV('a,b\n12" pipe,3\nx,4\n'), [['a', 'b'], ['12" pipe', '3'], ['x', '4']]);
  assert.deepEqual(parseCSV('a;b;c\n12" pipe;3,5;4\n'), [['a', 'b', 'c'], ['12" pipe', '3,5', '4']]);
});
test('unterminated quote gives a warning', () => {
  const r = parseCSVReport('a,b\n"x,1\n2,3\n');
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /row 2 is never closed/);
  assert.deepEqual(parseCSVReport('a,b\n"x",1\n').warnings, []);
});
test('ragged rows keep extra cells as Column N and warn', () => {
  const r = parseCSVReport('a,b\n1,2,3\n4,5\n');
  assert.match(r.warnings[0], /Row 2 has more values/);
  const ds = fromRows(r.rows);
  assert.deepEqual(ds.columns, ['a', 'b', 'Column 3']);
  assert.deepEqual(ds.rows, [{ a: 1, b: 2, 'Column 3': 3 }, { a: 4, b: 5, 'Column 3': null }]);
});

import { fromRowsReport } from '../src/dataset.js';
test('fromWorkbook reads cell values, not display formats', () => {
  const ws = XLSX.utils.aoa_to_sheet([['Betrag', 'Anteil', 'Datum', 'Ja'], [1234, 0.125, 45306, true], [56789, 0.5, 45307, false]]);
  ws.A2.z = '#,##0'; ws.A3.z = '#,##0'; ws.B2.z = '0%'; ws.B3.z = '0%'; ws.C2.z = 'm/d/yy'; ws.C3.z = 'dd.mm.yyyy';
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'S1');
  const ds = fromWorkbook(XLSX, XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  assert.deepEqual(ds.rows.map(r => r.Betrag), [1234, 56789]);
  assert.deepEqual(ds.rows.map(r => r.Anteil), [0.125, 0.5]);
  assert.deepEqual(ds.rows.map(r => r.Datum), ['2024-01-15', '2024-01-16']);
  assert.equal(ds.types.Datum, 'date');
  assert.equal(ds.types.Betrag, 'number');
  assert.deepEqual(ds.rows.map(r => r.Ja), ['TRUE', 'FALSE']);
});
test('number convention decided per column: German thousands dots + decimal comma', () => {
  const r = fromRowsReport([['Betrag'], ['850'], ['1.234'], ['2.500'], ['12,5'], ['1.234.567']]);
  assert.deepEqual(r.dataset.rows.map(x => x.Betrag), [850, 1234, 2500, 12.5, 1234567]);
  assert.deepEqual(r.warnings, []);
});
test('number convention decided per column: English thousands commas + decimal dot', () => {
  const r = fromRowsReport([['Amount'], ['850'], ['1,234'], ['2,500.50'], ['12.5'], ['1,234,567']]);
  assert.deepEqual(r.dataset.rows.map(x => x.Amount), [850, 1234, 2500.5, 12.5, 1234567]);
  assert.deepEqual(r.warnings, []);
});
test('ambiguous separators keep the old reading and warn', () => {
  const r = fromRowsReport([['Wert'], ['850'], ['1.234'], ['2.500']]);
  assert.deepEqual(r.dataset.rows.map(x => x.Wert), [850, 1.234, 2.5]);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /Column "Wert": is 1\.234 one thousand two hundred thirty-four, or one point two three four\? Check a few values\./);
  assert.deepEqual(fromRows([['Wert'], ['850'], ['1.234']]).rows.map(x => x.Wert), [850, 1.234]);
});
test('a column mixing decimal commas and decimal points is read per value and warns', () => {
  const r = fromRowsReport([['x'], ['1,5'], ['2,25'], ['1.5'], ['4']]);
  assert.deepEqual(r.dataset.rows.map(x => x.x), [1.5, 2.25, 1.5, 4]);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /Column "x": some values use a decimal comma/);
});
test('text columns produce no number warnings', () => {
  assert.deepEqual(fromRowsReport([['t'], ['a'], ['b'], ['1.234']]).warnings, []);
});
test('values with a leading zero (postcodes, codes) stay text', () => {
  assert.equal(detectType(['01067', '80331', '10115']), 'text');
  assert.equal(detectType(['007', '7']), 'text');
  assert.equal(detectType(['0,5', '1,5']), 'number');
  assert.equal(detectType(['0', '10']), 'number');
  const ds = fromRows([['PLZ'], ['01067'], ['80331']]);
  assert.deepEqual(ds.rows.map(r => r.PLZ), ['01067', '80331']);
});
