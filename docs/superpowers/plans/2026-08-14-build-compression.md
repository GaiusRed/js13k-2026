# Build Compression Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `npm run build` create a smaller valid js13k ZIP with portable Zopfli compression.

**Architecture:** The build retains its single-file ZIP writer and archive validation. A small exported compressor wrapper uses `@gfx/zopfli` to create raw Deflate data for the existing ZIP entry. The test suite verifies that the compressed data can be inflated exactly.

**Tech Stack:** Node.js ESM, esbuild, `@gfx/zopfli`, Node test runner, Node `zlib`.

## Global Constraints

- Keep the current Online menu and runtime flow unchanged.
- Do not mangle runtime property names.
- Do not require 7-Zip or any system-installed archiver.
- Keep a single root-level `index.html` ZIP entry.
- Keep the archive at or below 13,312 bytes.
- Keep the source code readable in the repository.

---

### Task 1: Replace raw Deflate with portable Zopfli

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `scripts/build.mjs`
- Modify: `test/build.test.mjs`

**Interfaces:**
- Produces: `compressRaw(content): Promise<Buffer>` from `scripts/build.mjs`.
- Consumes: `deflateAsync(input, options)` from `@gfx/zopfli`.
- Preserves: `validateEntry(names, bytes)` from `scripts/build.mjs`.

- [ ] **Step 1: Write the failing compressor round-trip test**

Add this import and test to `test/build.test.mjs`:

```js
import { inflateRawSync } from 'node:zlib';
import { compressRaw, validateEntry } from '../scripts/build.mjs';

test('compressRaw creates data that raw Deflate can restore', async () => {
  const source = Buffer.from('rainbows and unicorns '.repeat(128));

  const compressed = await compressRaw(source);

  assert.deepEqual(inflateRawSync(compressed), source);
});
```

Remove the former import that imports only `validateEntry`.

- [ ] **Step 2: Run the targeted test to verify the expected failure**

Run: `node --test --test-name-pattern="compressRaw creates" test/build.test.mjs`

Expected: FAIL because `scripts/build.mjs` does not export `compressRaw`.

- [ ] **Step 3: Install the portable build dependency**

Run: `npm install --save-dev @gfx/zopfli@^1.0.15`

Confirm that `package.json` and `package-lock.json` list `@gfx/zopfli` as a development dependency.

- [ ] **Step 4: Implement the compressor wrapper**

In `scripts/build.mjs`, replace the `deflateRawSync` import with `deflateAsync` from `@gfx/zopfli`. Add this exported function before `zipEntry`:

```js
export async function compressRaw(content) {
  const compressed = await deflateAsync(content, { numiterations: 15 });
  return Buffer.from(compressed);
}
```

Make `zipEntry` asynchronous. Replace its synchronous compression call with:

```js
const compressed = await compressRaw(source);
```

In `main`, await the ZIP writer:

```js
const archive = await zipEntry('index.html', entry);
```

Do not change the ZIP headers, CRC calculation, entry name, or validation.

- [ ] **Step 5: Run the targeted test to verify it passes**

Run: `node --test --test-name-pattern="compressRaw creates" test/build.test.mjs`

Expected: PASS. The test proves that Node restores the compressed bytes with raw Deflate.

- [ ] **Step 6: Build the submission archive**

Run: `npm run build`

Expected: The command creates `dist/entry.zip`, reports a byte count less than 6,917, and remains within 13,312 bytes.

### Task 2: Refresh release evidence

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: The fresh test count and archive byte count from Task 1 verification.
- Produces: Accurate release evidence for a new checkout.

- [ ] **Step 1: Run the complete test suite**

Run: `npm run test`

Expected: All tests pass. Record the `pass` total from the final test summary.

- [ ] **Step 2: Replace stale release evidence**

In the `Release evidence` section of `README.md`, replace the stale values `60 passing` and `5,235 bytes` with the values from the fresh complete test run and Zopfli build. Keep the browser smoke-test statement unchanged because this task does not run a browser test.

- [ ] **Step 3: Run final verification**

Run: `npm run test; npm run build`

Expected: All tests pass, the build succeeds, the archive contains only root-level `index.html`, and the ZIP remains below 13,312 bytes.