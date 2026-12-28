import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  findDuplicates, removeRows, missingReport, fillMissing, findOutliers, tidyText,
  privacyScan, maskColumn, dropColumn, smallGroupWarnings, nonNumericReport, History,
} from '../src/clean.js';

const mk = (columns, rows, types) => ({
  columns, rows,
  types: types ?? Object.fromEntries(columns.map(c => [c, rows.every(r => r[c] === null || typeof r[c] === 'number') ? 'number' : 'text'])),
});
const clone = x => structuredClone(x);

test('findDuplicates returns later identical rows', () => {
  const ds = mk(['a', 'b'], [{ a: 1, b: 'x' }, { a: 2, b: 'y' }, { a: 1, b: 'x' }, { a: 1, b: 'x' }, { a: 1, b: null }, { a: 1, b: null }]);
  assert.deepEqual(findDuplicates(ds), [2, 3, 5]);
});
test('findDuplicates distinguishes 1 from "1"', () => {
  const ds = mk(['a'], [{ a: 1 }, { a: '1' }]);
  assert.deepEqual(findDuplicates(ds), []);
});
test('removeRows does not mutate input', () => {
  const ds = mk(['a'], [{ a: 1 }, { a: 2 }, { a: 3 }]);
  const before = clone(ds);
  const out = removeRows(ds, [0, 2]);
  assert.deepEqual(out.rows, [{ a: 2 }]);
  assert.deepEqual(ds, before);
});
test('missingReport', () => {
  const ds = mk(['a', 'b'], [{ a: 1, b: null }, { a: null, b: null }, { a: 3, b: 'x' }, { a: 4, b: null }]);
  assert.deepEqual(missingReport(ds), { a: { missing: 1, percent: 25 }, b: { missing: 3, percent: 75 } });
  assert.deepEqual(missingReport(mk(['a'], [])), { a: { missing: 0, percent: 0 } });
});
test('fillMissing mean ignores nulls and stray strings, only fills null', () => {
  const ds = mk(['a'], [{ a: 2 }, { a: null }, { a: 4 }, { a: 'abc' }], { a: 'number' });
  const before = clone(ds);
  const out = fillMissing(ds, 'a', 'mean');
  assert.deepEqual(out.rows.map(r => r.a), [2, 3, 4, 'abc']);
  assert.deepEqual(ds, before);
});
test('fillMissing median, mode, value', () => {
  const ds = mk(['a'], [{ a: 1 }, { a: null }, { a: 2 }, { a: 10 }], { a: 'number' });
  assert.equal(fillMissing(ds, 'a', 'median').rows[1].a, 2);
  const t = mk(['c'], [{ c: 'b' }, { c: 'a' }, { c: 'a' }, { c: 'b' }, { c: null }], { c: 'text' });
  assert.equal(fillMissing(t, 'c', 'mode').rows[4].c, 'b'); // tie -> first occurring
  assert.equal(fillMissing(t, 'c', 'value', 'zzz').rows[4].c, 'zzz');
});
test('fillMissing with no usable values throws RangeError', () => {
  const ds = mk(['a'], [{ a: null }, { a: null }], { a: 'number' });
  assert.throws(() => fillMissing(ds, 'a', 'mean'), RangeError);
  assert.throws(() => fillMissing(ds, 'a', 'mode'), RangeError);
  const s = mk(['a'], [{ a: 'abc' }, { a: null }], { a: 'number' });
  assert.throws(() => fillMissing(s, 'a', 'median'), RangeError);
});
test('fillMissing unknown strategy / column', () => {
  const ds = mk(['a'], [{ a: 1 }]);
  assert.throws(() => fillMissing(ds, 'a', 'bogus'), RangeError);
  assert.throws(() => fillMissing(ds, 'zz', 'mean'), RangeError);
});
test('findOutliers Tukey', () => {
  const ds = mk(['a'], [1, 2, 3, 4, 100].map(a => ({ a })), { a: 'number' });
  assert.deepEqual(findOutliers(ds, 'a'), { indices: [4], low: -1, high: 7 });
});
test('findOutliers ignores nulls and strings', () => {
  const ds = mk(['a'], [{ a: 1 }, { a: null }, { a: 'abc' }, { a: 2 }, { a: 3 }, { a: 4 }, { a: 100 }], { a: 'number' });
  assert.deepEqual(findOutliers(ds, 'a').indices, [6]);
});
test('findOutliers with no numbers gives empty result', () => {
  const ds = mk(['a'], [{ a: null }], { a: 'number' });
  assert.deepEqual(findOutliers(ds, 'a').indices, []);
});
test('nonNumericReport', () => {
  const ds = mk(['a', 'b'], [{ a: 1, b: 'x' }, { a: 'abc', b: 'y' }, { a: null, b: 'z' }, { a: 'q', b: 'w' }, { a: 'r', b: 'w' }, { a: 's', b: 'w' }], { a: 'number', b: 'text' });
  assert.deepEqual(nonNumericReport(ds), { a: { count: 4, examples: ['abc', 'q', 'r'] } });
});
test('tidyText trims, collapses, unifies case to most frequent', () => {
  const ds = mk(['a'], [' Yes', 'yes', 'YES ', 'no'].map(a => ({ a })), { a: 'text' });
  assert.deepEqual(tidyText(ds, 'a').rows.map(r => r.a), ['Yes', 'Yes', 'Yes', 'no']);
  const ds2 = mk(['a'], ['a  b', 'A B', 'A B', null].map(a => ({ a })), { a: 'text' });
  assert.deepEqual(tidyText(ds2, 'a').rows.map(r => r.a), ['A B', 'A B', 'A B', null]);
});
test('tidyText leaves numbers alone', () => {
  const ds = mk(['a'], [{ a: 1 }, { a: ' x ' }], { a: 'text' });
  assert.deepEqual(tidyText(ds, 'a').rows.map(r => r.a), [1, 'x']);
});
test('privacyScan by header (whole tokens)', () => {
  const ds = mk(['E-Mail', 'user_id', 'Kunden-ID', 'Valid', 'Idee', 'Ident', 'Video', 'Vorname', 'PLZ', 'Telefon', 'Score'],
    [{}], {});
  const found = Object.fromEntries(privacyScan(ds).map(f => [f.column, f.kind]));
  assert.deepEqual(found, { 'E-Mail': 'email', user_id: 'id', 'Kunden-ID': 'id', Vorname: 'name', PLZ: 'postcode', Telefon: 'phone' });
  privacyScan(ds).forEach(f => assert.ok(f.reason.length > 10));
});
test('privacyScan by value patterns with innocent header', () => {
  const ds = mk(['x', 'y', 'z', 'w'], [
    { x: 'a@b.de', y: '+49 170 1234567', z: 'DE89 3704 0044 0532 0130 00', w: 'hello' },
    { x: 'c@d.com', y: '0170-7654321', z: 'DE89 3704 0044 0532 0130 00', w: 'a@b.de' },
    { x: null, y: null, z: null, w: 'world' },
  ], { x: 'text', y: 'text', z: 'text', w: 'text' });
  const found = Object.fromEntries(privacyScan(ds).map(f => [f.column, f.kind]));
  assert.equal(found.x, 'email');
  assert.equal(found.y, 'phone');
  assert.equal(found.z, 'id');
  assert.equal(found.w, undefined);
});
test('privacyScan reports each column once', () => {
  const ds = mk(['email'], [{ email: 'a@b.de' }], { email: 'text' });
  assert.equal(privacyScan(ds).length, 1);
});
test('maskColumn stable per distinct value, nulls stay null', () => {
  const ds = mk(['n', 'v'], [{ n: 'Ann', v: 1 }, { n: 'Bob', v: 2 }, { n: 'Ann', v: 3 }, { n: null, v: 4 }], { n: 'text', v: 'number' });
  const before = clone(ds);
  const out = maskColumn(ds, 'n');
  assert.deepEqual(out.rows.map(r => r.n), ['Person 1', 'Person 2', 'Person 1', null]);
  assert.equal(out.types.n, 'text');
  assert.deepEqual(ds, before);
});
test('dropColumn', () => {
  const ds = mk(['a', 'b'], [{ a: 1, b: 2 }], { a: 'number', b: 'number' });
  const before = clone(ds);
  const out = dropColumn(ds, 'a');
  assert.deepEqual(out, { columns: ['b'], rows: [{ b: 2 }], types: { b: 'number' } });
  assert.deepEqual(ds, before);
});
test('smallGroupWarnings', () => {
  const rows = [...'aaaaaabbbc'].map(g => ({ g }));
  const ds = mk(['g'], rows, { g: 'text' });
  assert.deepEqual(smallGroupWarnings(ds, 'g'), [{ value: 'b', count: 3 }, { value: 'c', count: 1 }]);
  assert.deepEqual(smallGroupWarnings(ds, 'g', 3), [{ value: 'c', count: 1 }]);
});
test('History apply/undo/log', () => {
  const ds = mk(['a'], [{ a: 1 }, { a: 2 }], { a: 'number' });
  const h = new History(ds);
  assert.equal(h.undo(), ds); // nothing to undo
  h.apply('remove first', d => removeRows(d, [0]));
  h.apply('drop a', d => dropColumn(d, 'a'));
  assert.deepEqual(h.log, ['remove first', 'drop a']);
  assert.deepEqual(h.current.columns, []);
  const back = h.undo();
  assert.equal(back, h.current);
  assert.deepEqual(h.current.rows, [{ a: 2 }]);
  assert.deepEqual(h.log, ['remove first']);
  h.undo();
  assert.equal(h.current, ds);
  assert.deepEqual(ds.rows, [{ a: 1 }, { a: 2 }]);
  assert.deepEqual(h.log, []);
});

test('privacyScan catches realistic German and English personal-data headers', () => {
  const expected = {
    Telefonnummer: 'phone', Handynummer: 'phone', Mobilnummer: 'phone', 'Phone number': 'phone',
    Firstname: 'name', Lastname: 'name', Surname: 'name', Familienname: 'name', FirstName: 'name', Kundenname: 'name', Name: 'name',
    Kundennummer: 'id', KundenID: 'id', UserID: 'id', Matrikelnummer: 'id', Personalnummer: 'id',
    Sozialversicherungsnummer: 'id', Kontonummer: 'id', 'Steuer-ID': 'id', Passport: 'id',
    Geburtsdatum: 'birthdate', Geburtstag: 'birthdate', 'Date of birth': 'birthdate',
    'Straße': 'postcode', Anschrift: 'postcode', Hausnummer: 'postcode', Wohnort: 'postcode', Ort: 'postcode', Stadt: 'postcode', City: 'postcode', Postleitzahl: 'postcode',
  };
  const cols = [...Object.keys(expected), 'Valid', 'Idee', 'Ident', 'Video', 'Score', 'Zufriedenheit', 'Region', 'Alter'];
  const found = Object.fromEntries(privacyScan(mk(cols, [{}], {})).map(f => [f.column, f.kind]));
  assert.deepEqual(found, expected);
});
test('privacyScan: birth-date reason is plain language', () => {
  const [f] = privacyScan(mk(['Geburtsdatum'], [{}], {}));
  assert.match(f.reason, /date of birth/);
});
test('privacyScan finds phone numbers stored as numbers', () => {
  const ds = mk(['Kontakt', 'Einkommen'], [
    { Kontakt: 4915112345678, Einkommen: 2500 }, { Kontakt: 491701234567, Einkommen: 3100.5 }, { Kontakt: null, Einkommen: 1800 },
  ], { Kontakt: 'number', Einkommen: 'number' });
  const found = Object.fromEntries(privacyScan(ds).map(f => [f.column, f.kind]));
  assert.deepEqual(found, { Kontakt: 'phone' });
});
