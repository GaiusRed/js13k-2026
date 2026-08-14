# Comprehensive Rules Online Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Rainbow Showdown follow the authoritative card list and comprehensive rules in offline and Online category matches.

**Architecture:** Keep one deterministic engine for offline and online games. Store card behavior as compact action data. Route each action through a generic effect-handler registry, including nested sequences and tag conditions. The match coordinator, relay host, and Canvas renderer consume the resulting game state and resolution events.

**Tech Stack:** Vanilla JavaScript ES modules, Canvas 2D, PartySocket relay helper, Node.js test runner, esbuild, Vite.

## Global Constraints

- [docs/ComprehensiveRules.md](../../ComprehensiveRules.md) and [docs/CardList.md](../../CardList.md) are the absolute gameplay source of truth.
- Retain one local human plus three random bots for offline mode.
- Retain public four-human matchmaking and host-authoritative online state.
- Do not add runtime dependencies or external assets.
- Keep the release ZIP at most 13,312 bytes with only root-level `index.html`.
- Do not create a Git commit without direct user permission.

## File Structure

| File | Responsibility |
| --- | --- |
| `src/cards.js` | Define the eight authoritative cards using reusable action data and create the 32-card deck. |
| `src/engine.js` | Provide action dispatch, target lookup, tag operations, resolution, cleanup, and victory decisions. |
| `src/match.js` | Control selection timeout, event playback, card discard, cleanup, and one-card draws. |
| `src/network.js` | Keep the host authoritative while broadcasting selection, resolution, cleanup, and winner state. |
| `src/render.js` | Draw the left/right target wheel, tags, deck count, selected cards, and effect events. |
| `test/engine.test.mjs` | Verify deck definitions and generic action behavior. |
| `test/round.test.mjs` | Verify rule resolution, targets, elimination, and winners. |
| `test/match.test.mjs` | Verify timeout selection and cleanup timing. |
| `test/network.test.mjs` | Verify host-side online state and selection validation. |
| `test/render.test.mjs` | Verify visible game labels and target lines. |
| `README.md` | Describe the authoritative rules and preserved Online category setup. |

---

### Task 1: Define the authoritative, data-only card catalog

**Files:**
- Modify: `src/cards.js`
- Modify: `test/engine.test.mjs`

**Interfaces:**
- Produces: `createDeck(): Card[]`, where `Card` has `id`, `name`, `speed`, and `effects`.
- Produces: action data with `type`, `target`, `amount`, `tag`, `rounds`, `present`, and `then` fields as required.
- Consumed by: `createGame()` and `resolveRound()`.

- [ ] **Step 1: Write failing catalog tests.**

```js
test('defines the authoritative Red and Unicorn action lists', () => {
  const deck = createDeck();
  assert.equal(deck.filter((card) => card.name === 'Red')[0].speed, 8);
  assert.equal(deck.filter((card) => card.name === 'Unicorn')[0].speed, 1);
  assert.equal(deck.filter((card) => card.name === 'Unicorn')[0].effects.some(
    (effect) => effect.type === 'damageTagDuration'
  ), true);
});

test('creates four copies of all eight authoritative cards', () => {
  const names = createDeck().map((card) => card.name);
  for (const name of ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet', 'Unicorn']) {
    assert.equal(names.filter((value) => value === name).length, 4);
  }
});
```

- [ ] **Step 2: Run `node --test test/engine.test.mjs` and verify that the catalog tests fail.**

- [ ] **Step 3: Replace the temporary card definitions with the Card List.**

Use only these reusable top-level action types:

```js
{ target: 'right', type: 'damage', amount: 2 }
{ target: 'self', type: 'setTag', tag: 'Infused', rounds: 4 }
{ target: 'left', type: 'ifTag', tag: 'Marked', present: true,
  then: [{ type: 'sequence', then: [
    { type: 'damage', amount: 3 },
    { type: 'removeTag', tag: 'Marked' }
  ] }]
}
```

Define all card effects in the exact written order. Use `ifTag` with `present: false` for Blue's Focused check. Use `damageTagDuration` followed by `removeAllTags` for Unicorn's all-player tag effect.

- [ ] **Step 4: Run `node --test test/engine.test.mjs` and verify that the catalog tests pass.**

### Task 2: Add generic effect and tag dispatch

**Files:**
- Modify: `src/engine.js`
- Modify: `test/engine.test.mjs`

**Interfaces:**
- Produces: `applyAction(game, action, ownerId, targetId): void`.
- Produces: `EFFECT_HANDLERS`, keyed by `damage`, `heal`, `setTag`, `removeTag`, `removeAllTags`, `damageTagDuration`, `ifTag`, and `sequence`.
- Produces: `setTag(player, tag, rounds): void` and `removeTag(player, tag): void`.
- Consumed by: `resolveRound()` and nested action handlers.

- [ ] **Step 1: Write failing generic-action tests.**

```js
test('replaces a tag duration without creating a duplicate', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].tags = [{ name: 'Infused', rounds: 4 }];
  applyAction(game, { type: 'setTag', tag: 'Infused', rounds: 2 }, 0, 0);
  assert.deepEqual(game.players[0].tags, [{ name: 'Infused', rounds: 2 }]);
});

test('runs a nested sequence only when its tag condition matches', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[1].tags = [{ name: 'Custom', rounds: 3 }];
  applyAction(game, { type: 'ifTag', tag: 'Custom', present: true,
    then: [{ type: 'sequence', then: [{ type: 'damage', amount: 2 }, { type: 'removeTag', tag: 'Custom' }] }] }, 0, 1);
  assert.equal(game.players[1].life, 6);
  assert.deepEqual(game.players[1].tags, []);
});
```

- [ ] **Step 2: Run `node --test test/engine.test.mjs` and verify that `applyAction` is not exported.**

- [ ] **Step 3: Implement the registry and generic tag helpers.**

`applyAction()` must look up `action.type` in `EFFECT_HANDLERS` and throw `Error('Unknown effect: ' + action.type)` for unsupported action types. `ifTag` must compare whether the target has `action.tag` to `action.present`. `sequence` and `ifTag` must call `applyAction()` in `then` order. `setTag` must replace the first matching tag or append a new tag.

- [ ] **Step 4: Run `node --test test/engine.test.mjs` and verify that all generic-action tests pass.**

### Task 3: Resolve authoritative rounds and game endings

**Files:**
- Modify: `src/engine.js`
- Modify: `test/round.test.mjs`

**Interfaces:**
- Produces: `resolveRound(game, tieSeed): ResolutionEvent[]`.
- Produces: `tickTags(game): Game`, `drawOnePerSurvivor(game): Game`, and `finishIfNoCards(game): boolean`.
- Consumes: `applyAction()`, `targetFor()`, and the card action data from Task 1.
- Consumed by: `lockRound()` and the online host.

- [ ] **Step 1: Replace obsolete rule tests with authoritative behavior tests.**

```js
test('discards an unresolved card when its owner is eliminated', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const red = game.deck.find((card) => card.name === 'Red');
  const orange = game.deck.find((card) => card.name === 'Orange');
  game.players[0].hand = [red];
  game.players[1].hand = [orange];
  game.players[1].life = 2;
  selectCard(game, 0, red.id);
  selectCard(game, 1, orange.id);
  resolveRound(game, 7);
  assert.equal(game.players[1].alive, false);
  assert.equal(game.events.some((event) => event.ownerId === 1), false);
});

test('Unicorn damages each target by total tag duration then removes all tags', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const unicorn = game.deck.find((card) => card.name === 'Unicorn');
  game.players[0].hand = [unicorn];
  game.players[1].tags = [{ name: 'Infused', rounds: 2 }, { name: 'Marked', rounds: 4 }];
  selectCard(game, 0, unicorn.id);
  resolveRound(game, 7);
  assert.equal(game.players[1].life, 2);
  assert.deepEqual(game.players[1].tags, []);
});

test('draws one card per surviving player during cleanup', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players.forEach((player) => { player.hand = [player.hand[0]]; });
  const deckBefore = game.deck.length;
  drawOnePerSurvivor(game);
  assert.deepEqual(game.players.map((player) => player.hand.length), [2, 2, 2, 2]);
  assert.equal(game.deck.length, deckBefore - 4);
});
```

- [ ] **Step 2: Run `node --test test/round.test.mjs` and verify failures for the grenade-rule and draw-to-four behavior.**

- [ ] **Step 3: Update resolution semantics.**

For every top-level card effect, compute the living targets, record an event, and dispatch its action for each target. After each effect, clamp life at zero, mark eliminated players, and end immediately when only one survivor remains. Before a card starts, skip it when its owner is no longer alive. Do not run its effects.

Keep the existing seeded shuffle for same-speed cards. Keep deck-out winner selection. Apply tag decay only to surviving players. Preserve equal highest-life winners.

- [ ] **Step 4: Add exact card-rule tests.**

Add focused tests for Red's Infused bonus, Orange's Infused check and removal, Yellow's all damage and self heal, Green's Marked removal, Blue's Marked sequence and Focused gain, Indigo's Focused heal and all-player removal, Violet's three ordered checks, and Unicorn's three ordered effects.

- [ ] **Step 5: Run `node --test test/round.test.mjs` and verify all authoritative rule tests pass.**

### Task 4: Align local match cleanup and event playback

**Files:**
- Modify: `src/match.js`
- Modify: `test/match.test.mjs`

**Interfaces:**
- Produces: `lockRound(match): Game` and `advanceReveal(match, now): ResolutionEvent | null`.
- Consumes: `resolveRound()`, `tickTags()`, `finishIfNoCards()`, and `drawOnePerSurvivor()` or an equivalent engine helper.
- Consumed by: `main.js` and `network.js`.

- [ ] **Step 1: Write failing cleanup tests.**

```js
test('decays tags and draws only one card after events finish', () => {
  const match = startLocalMatch(4);
  match.game.players[0].tags = [{ name: 'Focused', rounds: 1 }];
  const deckBefore = match.game.deck.length;
  lockRound(match);
  advanceReveal(match, match.revealStart + 10000);
  assert.deepEqual(match.game.players[0].tags, []);
  assert.equal(match.game.deck.length, deckBefore - 4);
});
```

- [ ] **Step 2: Run `node --test test/match.test.mjs` and verify the existing draw-to-four path fails the new expectation.**

- [ ] **Step 3: Remove `drawToFour()` from post-round cleanup.**

Discard every selected card that entered the round. After the final event, call tag decay, draw at most one card for each survivor, then check deck-out completion. Do not schedule another deadline after the game finishes.

- [ ] **Step 4: Keep timeout selection deterministic.**

Retain `chooseRandomCard()` for each surviving player without a selected card. Do not select a card for an eliminated player or a player with an empty hand.

- [ ] **Step 5: Run `node --test test/match.test.mjs test/bots.test.mjs` and verify all tests pass.**

### Task 5: Preserve host-authoritative Online category flow

**Files:**
- Modify: `src/network.js`
- Modify: `src/online.js`
- Modify: `test/network.test.mjs`
- Modify: `test/online.test.mjs`

**Interfaces:**
- Produces: `createHost(hostId, send, seed)` with `receive(message)` and `tick(now)`.
- Consumes: `selectCard()`, `lockRound()`, and serialized game state.
- Consumed by: `startOnlineSession()` and `main.js`.

- [ ] **Step 1: Write failing online-host tests.**

```js
test('does not broadcast state for an invalid or eliminated player selection', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.game().players[1].alive = false;
  host.receive({ type: 'choice', playerId: 1, cardId: 999 });
  assert.equal(messages.filter((message) => decodeMessage(message).type === 'state').length, 1);
});

test('broadcasts the resolved authoritative state after the round deadline', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.tick(Infinity);
  const state = decodeMessage(messages.at(-1)).state;
  assert.equal(state.phase, 'select');
  assert.equal(state.players.every((player) => player.selected === null), true);
});
```

- [ ] **Step 2: Run `node --test test/network.test.mjs test/online.test.mjs` and verify expected failures.**

- [ ] **Step 3: Keep all state transitions on the host.**

The host must accept only legal choices through `selectCard()`. At the deadline, it must use `lockRound()`, then broadcast the updated state or an `x` winner message. Preserve queue assignment, public matchmaking, relay error forwarding, and host-disconnect handling.

- [ ] **Step 4: Run `node --test test/network.test.mjs test/online.test.mjs` and verify all tests pass.**

### Task 6: Update the Target Wheel and project documentation

**Files:**
- Modify: `src/render.js`
- Modify: `test/render.test.mjs`
- Modify: `README.md`

**Interfaces:**
- Consumes: `match.game.deck`, `match.game.players`, `match.activeEvent`, and `match.localPlayerId`.
- Produces: canvas labels and target lines without an `Across` seat.

- [ ] **Step 1: Write failing renderer tests.**

```js
test('does not label an across opponent and shows deck count', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600,
    getContext: () => drawing, addEventListener() {} };
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [], tags: [] }));
  createRenderer(canvas).draw({
    game: { deck: [{ id: 1 }], players, events: [] },
    deadline: Date.now() + 5000
  });
  assert.equal(drawing.labels.includes('ACROSS'), false);
  assert.equal(drawing.labels.includes('DECK 1'), true);
});

test('shows each tag name and duration', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600,
    getContext: () => drawing, addEventListener() {} };
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [], tags: [] }));
  players[0].tags = [{ name: 'Infused', rounds: 2 }, { name: 'Marked', rounds: 4 }];
  createRenderer(canvas).draw({ game: { deck: [], players, events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('Infused 2 Marked 4'), true);
});
```

- [ ] **Step 2: Run `node --test test/render.test.mjs` and verify the obsolete `ACROSS` assertion fails.**

- [ ] **Step 3: Render the authoritative layout.**

Use three opponent positions with `LEFT`, `OPPONENT`, and `RIGHT` labels. Do not label an opponent as `ACROSS`. Continue to show cards, life, hand counts, face-down opponent cards, event target lines, acting labels, target labels, and tag durations. Add `DECK ${game.deck.length}` in the center area.

- [ ] **Step 4: Update the README.**

State that the card list and comprehensive rules are authoritative. State that offline bots and public four-player online matches remain available. Do not change the build or relay setup instructions.

- [ ] **Step 5: Run `node --test test/render.test.mjs test/main.test.mjs` and verify all tests pass.**

### Task 7: Validate the integrated entry

**Files:**
- Modify only if a failing test identifies a requirement gap.
- Test: `test/*.test.mjs`

**Interfaces:**
- Consumes: all completed production modules and tests.
- Produces: a passing test suite and valid release archive.

- [ ] **Step 1: Run the complete test suite.**

Run: `npm run test`

Expected: every Node.js test passes, including card definitions, generic action dispatch, full card resolution, cleanup, host state, renderer output, and build validation.

- [ ] **Step 2: Build the submission archive.**

Run: `npm run build`

Expected: `dist/entry.zip` contains only `index.html` at its root and has no more than 13,312 bytes.

- [ ] **Step 3: Inspect the final working tree.**

Run: `git status --short`

Expected: only the intended source, test, README, rules, design, and plan files appear.

- [ ] **Step 4: Record the build evidence in `README.md`.**

Replace the release evidence count and archive size with values from the final successful test and build run. Do not record a browser result unless a Chrome smoke test occurs.
