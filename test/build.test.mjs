import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEntry } from '../scripts/build.mjs';

test('accepts a root index.html archive under the js13k limit', () => {
  assert.deepEqual(validateEntry(['index.html'], 13312), []);
});

test('rejects an oversized or malformed archive', () => {
  assert.deepEqual(validateEntry(['dist/index.html'], 10), ['index.html must be at ZIP root']);
  assert.deepEqual(validateEntry(['index.html'], 13313), ['ZIP exceeds 13,312 bytes']);
});
