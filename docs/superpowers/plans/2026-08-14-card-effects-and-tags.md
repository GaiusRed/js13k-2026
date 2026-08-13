# Card Effects and Tags Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace single card effects with effect lists and add expiring player tags.

**Architecture:** Card data describes ordered effects. The engine resolves target lists for each effect, updates life and tags, and records readable events. The local controller decrements tags before each new selection round.

**Tech Stack:** JavaScript and the Node.js test runner.

## Audit Status

- [x] Task 1: Ordered card effects.
- [x] Task 2: Effect and tag resolution.
- [x] Task 3: Expiring tags.
- [x] Task 4: Effect and tag rendering.
- [x] Task 5: Release validation.

## Global Constraints

- Targets are only `self`, `left`, `right`, and `all`.
- Every card has `name`, `speed`, and `effects`.
- Tags decrement at the beginning of a new round.
- Tags with zero rounds are removed immediately.

---

### Task 1: Define ordered card effects

**Files:**
- Modify: `src/cards.js`
- Test: `test/engine.test.mjs`

- [ ] Write a failing test for effects lists and no `across` target.
- [ ] Run the test and verify failure.
- [ ] Define ordered `damage`, `heal`, `tag`, and conditional-damage effects.
- [ ] Run the engine test and verify success.

### Task 2: Resolve effects and tags

**Files:**
- Modify: `src/engine.js`
- Test: `test/round.test.mjs`

- [ ] Write failing tests for `Weaken`, conditional damage, and all targets.
- [ ] Run the tests and verify failure.
- [ ] Resolve each effect in order and record effect events.
- [ ] Run the round tests and verify success.

### Task 3: Tick tags before a new round

**Files:**
- Modify: `src/engine.js`
- Modify: `src/match.js`
- Test: `test/match.test.mjs`

- [ ] Write a failing tag-expiry test.
- [ ] Run the test and verify failure.
- [ ] Decrement tags before setting the new round deadline.
- [ ] Run the match tests and verify success.

### Task 4: Render effect events

**Files:**
- Modify: `src/render.js`
- Test: `test/render.test.mjs`

- [ ] Write a failing test for tag and conditional-effect text.
- [ ] Run the test and verify failure.
- [ ] Render the effect event text for the current action.
- [ ] Run the render tests and verify success.

### Task 5: Validate the release

- [ ] Run `npm run test`.
- [ ] Run `npm run build`.
- [ ] Confirm that the ZIP is at most 13,312 bytes.
