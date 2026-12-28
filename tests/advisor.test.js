import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, recommend } from '../src/advisor.js';

const base = { hasList: 'no', size: 'large', subgroups: 'no', spread: 'no', existingData: 'no' };
const ans = (o) => ({ ...base, ...o });

test('QUESTIONS has the five expected ids with options', () => {
  assert.deepEqual(QUESTIONS.map(q => q.id), ['hasList', 'size', 'subgroups', 'spread', 'existingData']);
  for (const q of QUESTIONS) {
    assert.ok(q.text.length > 0);
    assert.ok(q.options.length >= 2);
  }
});
test('existing data → existing-records', () => {
  const r = recommend(ans({ existingData: 'yes', hasList: 'yes', size: 'small' }));
  assert.equal(r.method, 'existing-records');
  assert.ok(r.title && r.why && Array.isArray(r.warnings));
});
test('small group with list → census', () => {
  assert.equal(recommend(ans({ hasList: 'yes', size: 'small' })).method, 'census');
});
test('list + compare groups → stratified', () => {
  assert.equal(recommend(ans({ hasList: 'yes', subgroups: 'yes' })).method, 'stratified');
});
test('list only → simple-random', () => {
  assert.equal(recommend(ans({ hasList: 'yes' })).method, 'simple-random');
});
test('no list, spread out → cluster', () => {
  assert.equal(recommend(ans({ spread: 'yes' })).method, 'cluster');
});
test('otherwise → convenience with warning', () => {
  const r = recommend(ans({}));
  assert.equal(r.method, 'convenience');
  assert.ok(r.warnings.includes('Results may not represent the whole group'));
});
test('missing answer → RangeError naming the question', () => {
  const { spread, ...rest } = base;
  assert.throws(() => recommend(rest), (e) => e instanceof RangeError && e.message.includes(QUESTIONS.find(q => q.id === 'spread').text));
  assert.throws(() => recommend({}), RangeError);
});
test('invalid option value → RangeError naming question and allowed labels', () => {
  for (const bad of ['maybe', 'Yes', 'medium', 1, true]) {
    assert.throws(() => recommend(ans({ hasList: bad })),
      (e) => e instanceof RangeError && e.message.includes(QUESTIONS[0].text) && e.message.includes('Yes') && e.message.includes('No'));
  }
  assert.throws(() => recommend(ans({ size: 'medium' })), RangeError);
});
