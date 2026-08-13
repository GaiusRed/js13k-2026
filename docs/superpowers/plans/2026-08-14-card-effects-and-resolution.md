# Card Effects and Resolution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add temporary card effects, all-player targeting, and an ordered action display.

**Architecture:** The engine produces one resolved event per target. Cards use engine helpers for one point of damage or healing. The local match controller exposes the current event, and Canvas renders only that event.

**Tech Stack:** JavaScript, Canvas 2D, Node.js test runner.

## Audit Status

- [x] Task 1: Effects and all targets.
- [x] Task 2: Active resolution actions.
- [x] Task 3: Source, target, and effect rendering.
- [x] Task 4: Release validation.

## Global Constraints

- Non-self cards deal 1 damage per target.
- Self cards heal their owner by 1 life with no maximum.
- All targets include every alive player.
- Resolution order remains speed-descending with seeded tie ordering.

---

### Task 1: Implement effects and all targets

**Files:**
- Modify: `src/cards.js`
- Modify: `src/engine.js`
- Test: `test/round.test.mjs`

- [ ] Write tests for damage, healing, and all-player events.
- [ ] Run the tests and verify failure.
- [ ] Add temporary effects and return a target list from the engine.
- [ ] Run the round tests and verify success.

### Task 2: Expose the active resolution action

**Files:**
- Modify: `src/match.js`
- Test: `test/match.test.mjs`

- [ ] Write a test for retaining the current resolved event.
- [ ] Run the test and verify failure.
- [ ] Set `match.activeEvent` after resolution.
- [ ] Run the match tests and verify success.

### Task 3: Render source, targets, and effect text

**Files:**
- Modify: `src/render.js`
- Test: `test/render.test.mjs`

- [ ] Write a test for action labels and one line per target.
- [ ] Run the test and verify failure.
- [ ] Render `ACTING`, `TARGET`, and action text from `activeEvent`.
- [ ] Run the render tests and verify success.

### Task 4: Validate the release

**Files:**
- Test: all tests

- [ ] Run `npm run test`.
- [ ] Run `npm run build`.
- [ ] Confirm that the ZIP remains within 13,312 bytes.
