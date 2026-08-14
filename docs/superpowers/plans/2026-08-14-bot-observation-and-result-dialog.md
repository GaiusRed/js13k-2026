# Bot Observation and Result Dialog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Continue a solo game after player 0 loses, then show the final result in a dialog over the battlefield.

**Architecture:** `src/match.js` will schedule bot-only rounds with a two-second deadline after reveal playback. `src/main.js` will advance these scheduled rounds and toggle a result overlay without leaving the match screen. The static overlay belongs to the match screen in `index.html`; `src/style.css` positions and styles it above the canvas.

**Tech Stack:** JavaScript ES modules, HTML, CSS, Node.js built-in test runner, Vite.

## Global Constraints

- Add no dependencies.
- Keep the archive at or below 13,312 bytes.
- Use a 2,000-millisecond delay between bot-only rounds.
- Keep the final canvas visible behind the result dialog.
- Do not change online match behavior.

---

## File Structure

- `src/match.js`: Stores and schedules the local bot-only round deadline.
- `src/main.js`: Locks scheduled local bot-only rounds and fills the result dialog.
- `index.html`: Keeps the dialog inside the match screen.
- `src/style.css`: Adds the overlay and dialog visual rules.
- `test/match.test.mjs`: Verifies delayed bot-only round progression.
- `test/ui.test.mjs`: Verifies the result dialog is part of the match screen.

### Task 1: Delay Local Bot-Only Rounds

**Files:**
- Modify: `src/match.js`
- Modify: `test/match.test.mjs`

**Interfaces:**
- Consumes: `cleanupRound(match, now)` and `lockRound(match)`.
- Produces: `match.botRoundDeadline`, which is `null` until a bot-only round is scheduled, then a timestamp in milliseconds.

- [ ] **Step 1: Write the failing test**

```js
test('waits two seconds before locking a bot-only round', () => {
  const match = startLocalMatch(4);
  match.game.players[0].life = 0;
  lockRound(match);
  const revealEnd = match.revealStart + match.game.events.length * 700;

  advanceReveal(match, revealEnd);

  assert.equal(match.game.players[0].alive, false);
  assert.equal(match.game.phase, 'select');
  assert.equal(match.botRoundDeadline, revealEnd + 2000);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/match.test.mjs`

Expected: FAIL because the current cleanup code locks the bot-only round immediately.

- [ ] **Step 3: Write minimal implementation**

```js
const botRoundDelayMs = 2000;

// In startLocalMatch()
botRoundDeadline: null,

// In cleanupRound(), after prepareLocalRound(match)
if (!game.players[0].alive) {
  match.botRoundDeadline = now + botRoundDelayMs;
  syncPlayback(match);
  return;
}
```

Remove the immediate `lockRound(match)` call from local cleanup. Keep `botRoundDeadline` as `null` for rounds where player 0 is alive.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test test/match.test.mjs`

Expected: PASS.

### Task 2: Advance Scheduled Bot-Only Rounds

**Files:**
- Modify: `src/main.js`
- Modify: `test/match.test.mjs`

**Interfaces:**
- Consumes: `match.botRoundDeadline`, `lockRound(match)`, and the local render-loop timestamp.
- Produces: `botRoundReady(match, now)`, which returns true only when a local bot-only round can start.

- [ ] **Step 1: Write the failing test**

```js
import { botRoundReady } from '../src/main.js';

test('identifies an expired bot-only round delay', () => {
  const match = startLocalMatch(4);
  match.game.players[0].alive = false;
  match.game.players[0].life = 0;
  match.botRoundDeadline = 5000;

  assert.equal(botRoundReady(match, 4999), false);
  assert.equal(botRoundReady(match, 5000), true);
});
```

This state test defines the deadline condition that the browser loop uses. Keep the existing test that verifies bot-only rounds continue after defeat.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/match.test.mjs`

Expected: FAIL because `botRoundReady` does not exist.

- [ ] **Step 3: Write minimal implementation**

In `src/main.js`, export this pure helper:

```js
export function botRoundReady(match, now) {
  return !match.isOnline && Boolean(match.botRoundDeadline) && now >= match.botRoundDeadline;
}
```

Then add this local-only branch before `advanceReveal(match)`:

```js
const now = Date.now();
if (botRoundReady(match, now)) {
  match.botRoundDeadline = null;
  lockRound(match);
}
if (!isOnline && match.activeEvent) advanceReveal(match, now);
```

The branch must not run for `isOnline` matches.

- [ ] **Step 4: Run the focused tests**

Run: `node --test test/match.test.mjs test/main.test.mjs`

Expected: PASS.

### Task 3: Add Battlefield Result Dialog

**Files:**
- Modify: `index.html`
- Modify: `src/style.css`
- Modify: `test/ui.test.mjs`

**Interfaces:**
- Consumes: `data-result-dialog`, `data-result-heading`, `data-result-summary`, and existing `data-action` buttons.
- Produces: An initially hidden dialog that remains inside `[data-screen="match"]`.

- [ ] **Step 1: Write the failing test**

```js
test('keeps the result dialog inside the match screen', () => {
  const markup = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(markup, /data-screen="match"[\s\S]*data-result-dialog/);
  assert.match(markup, /data-result-dialog[^>]*hidden/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/ui.test.mjs`

Expected: FAIL because the result screen is separate from the match screen.

- [ ] **Step 3: Write minimal markup and styles**

Replace the standalone result screen with this content inside the match screen, after the canvas:

```html
<div class="result-overlay" data-result-dialog hidden role="dialog" aria-modal="true" aria-labelledby="result-heading">
  <div class="panel result-panel">
    <p class="eyebrow">MATCH COMPLETE</p>
    <h2 id="result-heading" data-result-heading>VICTORY</h2>
    <p data-result-summary></p>
    <button class="action primary" data-action="replay">PLAY AGAIN</button>
    <button class="link" data-action="main-menu">MAIN MENU</button>
  </div>
</div>
```

Add CSS rules that pin `.result-overlay` to all four edges of the match screen, use a translucent dark background, and center `.result-panel`. Do not add a result `data-screen` section.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test test/ui.test.mjs`

Expected: PASS.

### Task 4: Populate and Show the Dialog

**Files:**
- Modify: `src/main.js`
- Modify: `test/ui.test.mjs`

**Interfaces:**
- Consumes: `match.game.winners`, `match.game.players`, `data-result-dialog`, `data-result-heading`, and `data-result-summary`.
- Produces: A visible dialog after the final local match result, with winner and life-total text.

- [ ] **Step 1: Write the failing test**

```js
test('styles the result dialog as an overlay', () => {
  const stylesheet = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(stylesheet, /\.result-overlay\{[^}]*position:fixed/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/ui.test.mjs`

Expected: FAIL because no result overlay exists.

- [ ] **Step 3: Write minimal implementation**

In `src/main.js`, replace the `controller.show('result')` and `renderScreen('result')` calls with:

```js
const winners = match.game.winners.map((id) => `PLAYER ${id + 1}`).join(', ');
const finalLife = match.game.players.map((player) => `P${player.id + 1}: ${player.life}`).join(' · ');
resultHeading.textContent = match.game.winners.includes(0) ? 'VICTORY' : 'DEFEAT';
resultSummary.textContent = `WINNER: ${winners}\n${finalLife}`;
resultDialog.hidden = false;
```

Hide `resultDialog` in both `onStartSolo` and `onReplay`. The match screen must remain active when the dialog appears.

- [ ] **Step 4: Run focused tests**

Run: `node --test test/ui.test.mjs test/main.test.mjs`

Expected: PASS.

### Task 5: Verify Browser Flow and Production Output

**Files:**
- Modify: None expected.

**Interfaces:**
- Consumes: The completed local flow and result dialog.
- Produces: Test and browser evidence.

- [ ] **Step 1: Run all tests**

Run: `npm test`

Expected: PASS with zero failures.

- [ ] **Step 2: Run production build**

Run: `npm run build`

Expected: `dist/entry.zip` is at or below 13,312 bytes.

- [ ] **Step 3: Validate browser navigation**

Use the browser to open the app. Select `PLAY`, then `SOLO`, then return to `MAIN MENU`. Confirm that each control changes the visible screen.

- [ ] **Step 4: Inspect code errors**

Run the editor error check for `src/main.js`, `src/match.js`, `src/style.css`, `test/match.test.mjs`, and `test/ui.test.mjs`.

Expected: No errors.
