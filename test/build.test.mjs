import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import test from 'node:test';
import { compressRaw, validateEntry } from '../scripts/build.mjs';

test('accepts a root index.html archive under the js13k limit', () => {
  assert.deepEqual(validateEntry(['index.html'], 13312), []);
});

test('rejects an oversized or malformed archive', () => {
  assert.deepEqual(validateEntry(['dist/index.html'], 10), ['index.html must be at ZIP root']);
  assert.deepEqual(validateEntry(['index.html'], 13313), ['ZIP exceeds 13,312 bytes']);
});

test('compressRaw creates data that raw Deflate can restore', async () => {
  const source = Buffer.from('rainbows and unicorns '.repeat(128));

  const compressed = await compressRaw(source);

  assert.deepEqual(inflateRawSync(compressed), source);
});

test('build produces a readable ZIP with only root index.html', () => {
  const build = spawnSync(process.execPath, ['scripts/build.mjs'], { encoding: 'utf8' });
  assert.equal(build.status, 0, build.stderr);
  const archive = readFileSync('dist/entry.zip');
  const central = archive.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  const length = archive.readUInt16LE(central + 28);
  assert.equal(archive.subarray(central + 46, central + 46 + length).toString(), 'index.html');
  assert.ok(archive.length <= 13312);
});
