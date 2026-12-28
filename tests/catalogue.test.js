import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCatalogue } from '../src/topics.js';

test('the full built-in catalogue passes validation with the default limits', () => {
  const problems = validateCatalogue();
  assert.deepEqual(problems, [], `Catalogue problems:\n${problems.join('\n')}`);
});
