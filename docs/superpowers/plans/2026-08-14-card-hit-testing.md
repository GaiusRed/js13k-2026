# Card Hit Testing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make each visible part of a hand card select the matching card.

**Architecture:** Keep the canvas renderer as the only interaction layer. Derive the hit-test origin from the same hand-length layout used to draw cards. This avoids DOM overlays, helper objects, and runtime dependencies.

**Tech Stack:** JavaScript ES modules, Node.js test runner, Vite, esbuild, Zopfli, Playwright.

## Global Constraints

- The final ZIP file must not exceed 13,312 bytes.
- Do not add dependencies or DOM elements.
- Preserve the existing renderer API: `createRenderer(canvas)` and `onCardSelect(listener)`.

---

### Task 1: Correct Canvas Card Selection

**Files:**
- Modify: `test/render.test.mjs`
- Modify: `src/render.js`

**Interfaces:**
- Consumes: `createRenderer(canvas)` and `onCardSelect(listener)`.
- Produces: a card click callback that receives the index of the clicked card.

- [ ] **Step 1: Write the failing tests**

Add these tests after the existing `reports the clicked local card index` test:

```js
test('reports the first card when its left half is clicked', () => {
  const drawing = context();
  let click;
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener(type, listener) { if (type === 'click') click = listener; } };
  const renderer = createRenderer(canvas);
  let selected = null;
  renderer.onCardSelect((index) => { selected = index; });
  click({ offsetX: 220, offsetY: 560 });
  assert.equal(selected, 0);
});

test('reports the second card when its left half is clicked', () => {
  const drawing = context();
  let click;
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener(type, listener) { if (type === 'click') click = listener; } };
  const renderer = createRenderer(canvas);
  let selected = null;
  renderer.onCardSelect((index) => { selected = index; });
  click({ offsetX: 300, offsetY: 560 });
  assert.equal(selected, 1);
});
```

- [ ] **Step 2: Run the renderer tests to verify failure**

Run: `node --test test/render.test.mjs`

Expected: The first-card test receives `-1`. The second-card test receives `0`.


- [ ] **Step 3: Implement the minimal hit-test change**

Store the hand-derived first-card left edge in `createRenderer`. Update it in `draw(match)`. Use it in the click listener:

```js
let firstCardLeft = 0;

// In draw(match), after the hand is read:
firstCardLeft = width / 2 - hand.length * 40 - 34;

// In the click listener:
select(Math.floor((event.offsetX - firstCardLeft) / 80));
```

Keep the existing vertical hit-test.

- [ ] **Step 4: Run the renderer tests to verify success**

Run: `node --test test/render.test.mjs`

Expected: All renderer tests pass.

- [ ] **Step 5: Run the full verification**

Run: `npm test; npm run build`

Expected: All tests pass and the build prints a ZIP size at or below 13,312 bytes.

- [ ] **Step 6: Repeat the browser reproduction**

Use Playwright with an 800 by 600 viewport. Start a solo match. Click x=220 and y=560 to select the first card. Start another match. Click x=300 and y=560 to select the second card. Confirm each debug event for player 0 selects the matching card.

- [ ] **Step 7: Check the branch diff**

Run: `git status --short; git diff --check; git diff --stat`

Expected: The diff contains the renderer, regression tests, and the design and plan documents. There are no whitespace errors.

### Task 2: Complete Zero-Event Finish Playback

**Files:**
- Modify: `test/match.test.mjs`
- Modify: `src/match.js`

**Interfaces:**
- Consumes: `lockRound(match)`.
- Produces: a finished match with `revealFinished` set when it has no playback event.

- [ ] **Step 1: Write the failing test**

```js
test('finishes playback when a round starts with one survivor', () => {
  const match = startLocalMatch(4);
  for (const player of match.game.players.slice(1)) {
    player.life = 0;
    player.alive = false;
  }
  lockRound(match);
  assert.equal(match.game.phase, 'finished');
  assert.equal(match.activeEvent, null);
  assert.equal(match.revealFinished, true);
});
```

- [ ] **Step 2: Run the test to verify failure**

Run: `node --test test/match.test.mjs`

Expected: The test fails because `revealFinished` is false.

- [ ] **Step 3: Implement the minimal state change**

Replace the fixed false value after `match.activeEvent` is assigned:

```js
match.revealFinished = !match.activeEvent;
```

- [ ] **Step 4: Run final verification**

Run: `npm test; npm run build`

Expected: All tests pass and the ZIP file remains at or below 13,312 bytes.
