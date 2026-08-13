# js13k Online Card Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create an offline-first four-player card game and a release command that creates a valid js13k Online entry ZIP.

**Architecture:** The pure game engine owns the deck, player state, round resolution, targeting, and end conditions. Canvas presents a Target Wheel view. Single player runs the engine locally with random bots. Online multiplayer uses the js13k-hosted PartySocket module and one temporary client host.

**Tech Stack:** JavaScript, Canvas 2D, Node.js test runner, Vite, esbuild, PartySocket ESM.

## Audit Status

- [x] Task 1: Development and release commands.
- [x] Task 2: Deck and game-state primitives.
- [x] Task 3: Selection, target rules, and round resolution. The later tag design supersedes `across` and placeholder effects.
- [x] Task 4: Random bots and offline controller.
- [~] Task 5: Target Wheel and local input. The timed action display works. A simultaneous face-down reveal stage remains pending.
- [~] Task 6: PartySocket matchmaking and host authority. The protocol works with test sockets. Per-effect online state synchronization and real relay validation remain pending.
- [~] Task 7: Archive validation and browser behavior. Automated archive checks and Chrome smoke checks pass. Full interactive browser flow validation remains pending.

## Global Constraints

- The release archive must be `dist/entry.zip` and must not exceed 13,312 bytes.
- The archive must contain only root-level `index.html`.
- Runtime code must not import a package from `node_modules`.
- Online code can import the js13k-hosted PartySocket ESM helper.
- The offline game must run with one human and three random bots.
- The online game must use exactly four human players.
- Do not implement card effects in this plan. Define cards so an effect can be added later.
- Do not create a Git commit without direct user permission.

---

## File Structure

- `package.json`: Development commands and development-only dependencies.
- `index.html`: Development HTML page. The release build inlines the game script and styles into this file.
- `src/cards.js`: Card identifiers and placeholder definitions.
- `src/engine.js`: Pure game state, round lifecycle, targeting, and victory rules.
- `src/random.js`: Seeded random generator and shuffle helpers.
- `src/bots.js`: Random legal bot choice.
- `src/match.js`: Local game controller and timeout handling.
- `src/network.js`: PartySocket relay protocol, matchmaking, and host authority.
- `src/render.js`: Canvas Target Wheel renderer and input hit testing.
- `src/main.js`: Application startup and mode selection.
- `src/style.css`: Development CSS that the release builder inlines.
- `scripts/build.mjs`: Release builder, ZIP writer, and archive checks.
- `test/*.test.mjs`: Node tests for game rules and package validity.

## Task 1: Establish the development and release commands

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `src/style.css`
- Create: `scripts/build.mjs`
- Create: `test/build.test.mjs`

**Interfaces:**
- Produces `npm run dev`, `npm run test`, and `npm run build`.
- Produces `dist/entry.zip` from `index.html`, `src/main.js`, and `src/style.css`.

- [ ] **Step 1: Write the failing package test**

```js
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test test/build.test.mjs`

Expected: FAIL because `scripts/build.mjs` does not exist.

- [ ] **Step 3: Create `package.json` with development-only dependencies**

```json
{
  "name": "js13k-2026-card-game",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "test": "node --test",
    "build": "node scripts/build.mjs"
  },
  "devDependencies": {
    "esbuild": "^0.25.0",
    "vite": "^7.0.0"
  }
}
```

- [ ] **Step 4: Implement the minimal archive validator**

Export `validateEntry(names, bytes)` from `scripts/build.mjs`. Return an array containing `index.html must be at ZIP root` unless `names` is exactly `['index.html']`. Return `ZIP exceeds 13,312 bytes` when `bytes > 13312`.

- [ ] **Step 5: Add the development page and style entry point**

Create `index.html` with a `canvas` element, a `script type="module" src="/src/main.js"`, and a stylesheet reference to `/src/style.css`. Create `src/style.css` with a full-page dark background and a canvas that scales to the viewport.

- [ ] **Step 6: Run the test to verify it passes**

Run: `npm install; npm run test -- test/build.test.mjs`

Expected: PASS.

- [ ] **Step 7: Implement the release builder**

Use esbuild with these options:

```js
const result = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020'
});
```

Read `index.html` and `src/style.css`. Replace the stylesheet and module-script tags with one `<style>` element and one regular `<script>` element containing the minified results. Create `dist/index.html`. Use Node `zlib` and a small ZIP writer in this script to write `dist/entry.zip` containing only `index.html`. Call `validateEntry(['index.html'], zip.length)`. Print the archive byte count. Set a nonzero process exit code when validation returns any message.

- [ ] **Step 8: Verify the developer commands**

Run: `npm run dev`

Expected: Vite starts a local preview server.

Run: `npm run build`

Expected: `dist/entry.zip` is created or the command fails with a clear byte-limit message.

## Task 2: Build deterministic deck and game-state primitives

**Files:**
- Create: `src/cards.js`
- Create: `src/random.js`
- Create: `src/engine.js`
- Create: `test/engine.test.mjs`

**Interfaces:**
- Produces `createGame(seed, playerKinds)` and `drawToFour(game)` from `src/engine.js`.
- Produces `CARD_NAMES` with the eight required names from `src/cards.js`.
- Produces `createRandom(seed)` and `shuffle(items, random)` from `src/random.js`.

- [ ] **Step 1: Write failing deck tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from '../src/engine.js';

test('creates a 32-card deck and gives every player four cards', () => {
  const game = createGame(7, ['human', 'bot', 'bot', 'bot']);
  assert.equal(game.players.length, 4);
  assert.deepEqual(game.players.map((player) => player.hand.length), [4, 4, 4, 4]);
  assert.equal(game.deck.length, 16);
  assert.deepEqual(game.players.map((player) => player.life), [8, 8, 8, 8]);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- test/engine.test.mjs`

Expected: FAIL because `createGame()` does not exist.

- [ ] **Step 3: Add card and seeded random definitions**

Create `CARD_NAMES` as `['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet', 'Unicorn']`. Create four card instances of each name. Each card definition must include `name`, `speed`, and `target`. Give speeds placeholder values. Set `effect` to `null` until the card-design pass.

Implement a compact deterministic generator such as Mulberry32. `shuffle()` must return a new shuffled array and not mutate the input array.

- [ ] **Step 4: Implement initial state**

`createGame(seed, playerKinds)` must create four players with these properties:

```js
{ id: 0, kind: 'human', life: 8, hand: [], selected: null, alive: true }
```

Shuffle the 32-card deck, then call `drawToFour(game)`. Set `game.discard` to `[]`, `game.phase` to `'select'`, and `game.seed` to the supplied seed.

- [ ] **Step 5: Run the engine test to verify it passes**

Run: `npm run test -- test/engine.test.mjs`

Expected: PASS.

## Task 3: Add legal selections, target rules, and round resolution

**Files:**
- Modify: `src/engine.js`
- Modify: `src/random.js`
- Create: `test/round.test.mjs`

**Interfaces:**
- Produces `selectCard(game, playerId, cardId)`.
- Produces `resolveRound(game, tieSeed)`.
- Produces `nextAliveLeft(game, playerId)`.

- [ ] **Step 1: Write failing rule tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, nextAliveLeft, resolveRound } from '../src/engine.js';

test('skips defeated players when finding the target on the left', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[3].alive = false;
  assert.equal(nextAliveLeft(game, 0), 2);
});

test('ends immediately when one survivor remains', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[1].life = 0;
  game.players[2].life = 0;
  game.players[3].life = 0;
  resolveRound(game, 12);
  assert.equal(game.phase, 'finished');
  assert.deepEqual(game.winners, [0]);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- test/round.test.mjs`

Expected: FAIL because the exported rule functions do not exist.

- [ ] **Step 3: Implement choice and target rules**

`selectCard()` must accept only a card in the active player hand. It must replace an earlier selection until resolution begins. Cards own their target rule. A player never selects a target.

`nextAliveLeft()` must scan counterclockwise from the owner. It must skip defeated players. It must return `null` when no opponent remains alive.

- [ ] **Step 4: Implement seeded speed ordering**

`resolveRound()` must collect every selected card, including cards owned by players that become defeated during the same round. Sort by speed descending. For equal speeds, shuffle only that equal-speed group with `createRandom(tieSeed)`.

Each resolution must record an event with `ownerId`, `cardId`, and `targetId`. When an effect becomes available, apply it after target calculation. After each event, mark players with life less than or equal to zero as defeated. If one alive player remains, set `phase` to `'finished'`, set `winners` to that player ID, and stop the resolution loop.

- [ ] **Step 5: Add deck-exhaustion winner tests**

Add a test where every active hand is empty and `deck` is empty. Call the round-completion function. Verify that one highest-life player wins. Add a second test with equal highest life and verify both player IDs are in `winners`.

- [ ] **Step 6: Run the full rule suite**

Run: `npm run test -- test/engine.test.mjs test/round.test.mjs`

Expected: PASS.

## Task 4: Add random bots and the offline round controller

**Files:**
- Create: `src/bots.js`
- Create: `src/match.js`
- Create: `test/match.test.mjs`

**Interfaces:**
- Produces `chooseRandomCard(game, playerId, random)`.
- Produces `startLocalMatch(seed)` and `lockRound(match)`.

- [ ] **Step 1: Write the failing bot and timeout test**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { startLocalMatch, lockRound } from '../src/match.js';

test('fills every missing selection at timeout', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  assert.equal(match.game.players.every((player) => player.selected), true);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- test/match.test.mjs`

Expected: FAIL because `startLocalMatch()` does not exist.

- [ ] **Step 3: Implement random choices**

`chooseRandomCard()` must return one random card ID from the player hand. It must not inspect life totals, card speeds, or effects.

`startLocalMatch()` must call `createGame(seed, ['human', 'bot', 'bot', 'bot'])` and set a five-second round deadline.

`lockRound()` must select a random legal card for every player without a selection. It must call `resolveRound()`, discard selected cards, draw active hands toward four cards while deck cards remain, then start the next round unless the game ended.

- [ ] **Step 4: Add a grenade-rule test**

Set up two selected cards. Make the first card defeat the second owner. Verify the second selected card still creates a resolution event when a second survivor remains. This test proves that only an immediate single-survivor victory stops later cards.

- [ ] **Step 5: Run the match tests**

Run: `npm run test -- test/match.test.mjs`

Expected: PASS.

## Task 5: Render the Target Wheel and accept local card input

**Files:**
- Create: `src/render.js`
- Create: `src/main.js`
- Modify: `src/style.css`

**Interfaces:**
- Produces `createRenderer(canvas)` with `draw(match)` and `onCardSelect(listener)`.
- Consumes a match whose `game.players` use the engine interface.

- [ ] **Step 1: Write a minimal renderer test**

Use a fake Canvas context that records calls. Write a test that creates a renderer with the fake canvas and asserts that `draw()` writes the labels `LEFT`, `ACROSS`, `RIGHT`, and `YOU`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- test/render.test.mjs`

Expected: FAIL because `createRenderer()` does not exist.

- [ ] **Step 3: Implement the Target Wheel**

Draw the local player at the bottom. Draw the three opponents at left, top, and right. Show life, hand count, and a single face-down rectangle for each opponent. Draw readable cards only for the local hand. Draw labels `LEFT`, `ACROSS`, and `RIGHT` next to opponent positions. Draw the seconds remaining in the center.

- [ ] **Step 4: Implement selection and reveal animation state**

Clicking or tapping a local hand card must call the selection listener with its card ID. A selected card must have a visible highlight. During reveal, draw all selected cards face down first, then show them and draw target lines in resolution order.

- [ ] **Step 5: Connect the local controller in `src/main.js`**

Start a single-player match by default. Create the renderer. Update the canvas on animation frames. Lock the current round at the five-second deadline. Do not show a console error when the PartySocket URL is absent.

- [ ] **Step 6: Run tests and preview manually**

Run: `npm run test`

Expected: PASS.

Run: `npm run dev`

Expected: a playable offline card selection interface with three bot opponents.

## Task 6: Add PartySocket public matchmaking and host authority

**Files:**
- Create: `src/network.js`
- Modify: `src/main.js`
- Create: `test/network.test.mjs`

**Interfaces:**
- Produces `connectOnline(relayUrl, clientId, onState)`.
- Produces compact message strings for queue, join, choice, state, and end.
- Uses `https://play.js13kgames.com/2026/online/partysocket.js` only in online mode.

- [ ] **Step 1: Write failing protocol tests**

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeMessage, encodeChoice } from '../src/network.js';

test('encodes a compact player card choice', () => {
  assert.equal(encodeChoice(2, 17), 'c,2,17');
  assert.deepEqual(decodeMessage('c,2,17'), { type: 'choice', playerId: 2, cardId: 17 });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- test/network.test.mjs`

Expected: FAIL because `encodeChoice()` does not exist.

- [ ] **Step 3: Implement a compact relay protocol**

Use these messages:

```text
q,<client-id>                 queue request
j,<host-id>,<seat>,<id>       player assignment
c,<seat>,<card-id>            latest selection
s,<encoded-state>             host game state
x,<winner-seat-list>          match result
```

The first queued client becomes host. The host assigns seats 0 through 3 as queue requests arrive. Start only when four seats are assigned. The host starts the five-second clock and sends serialized state after every change.

- [ ] **Step 4: Import PartySocket only when online begins**

Use dynamic ESM import:

```js
const { PartySocket } = await import(
  'https://play.js13kgames.com/2026/online/partysocket.js'
);
```

Create one PartySocket with the relay URL the js13k submit page provides. Use it only when the player selects Multiplayer. The offline path must not import or require the helper.

- [ ] **Step 5: Handle host loss and relay errors**

If the host disconnects or the socket closes during a match, show a short message and return all connected clients to the matchmaking screen. Do not attempt host migration. PartySocket reconnect behavior must remain enabled.

- [ ] **Step 6: Run protocol tests**

Run: `npm run test -- test/network.test.mjs`

Expected: PASS.

## Task 7: Validate the release archive and browser behavior

**Files:**
- Modify: `scripts/build.mjs`
- Modify: `README.md`
- Modify: `test/build.test.mjs`

**Interfaces:**
- Produces the final entry at `dist/entry.zip`.
- Documents exact commands and the required relay URL configuration.

- [ ] **Step 1: Write a failing release artifact test**

Add a test that runs the build script in a temporary directory. Inspect the generated ZIP with the project ZIP reader. Assert that its only entry is `index.html` and the byte length is less than or equal to 13,312.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- test/build.test.mjs`

Expected: FAIL until the builder produces the final archive.

- [ ] **Step 3: Finish release validation**

Make the build script fail with each of these exact messages:

```text
index.html must be at ZIP root
ZIP exceeds 13,312 bytes
```

Print a successful result in this form:

```text
Created dist/entry.zip: <bytes> / 13312 bytes
```

- [ ] **Step 4: Write `README.md`**

Document these commands:

```text
npm install
npm run dev
npm run test
npm run build
```

Document the js13k requirements: root-level `index.html`, 13,312-byte ZIP limit, GitHub readable source, Chrome verification, and the PartySocket exception for the Online category.

- [ ] **Step 5: Run final automated validation**

Run: `npm run test; npm run build`

Expected: all tests PASS and the release archive is valid and within the limit.

- [ ] **Step 6: Run browser smoke checks**

Run `npm run dev`. Check the offline flow in current Chrome:

1. Start a single-player game.
2. Select a card.
3. Let a round timeout occur.
4. Verify that bots select cards.
5. Verify simultaneous reveal and ordered resolution.
6. Verify that the browser console has no errors.

- [ ] **Step 7: Record release evidence**

Record the final ZIP byte count and browser versions in `README.md` before submission.
