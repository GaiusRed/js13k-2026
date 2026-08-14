# Neon Night UI and Round Timing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Neon Night screen-state interface, solo readiness behavior, and 30-second immediate-resolution multiplayer behavior.

**Architecture:** Keep the canvas renderer responsible for the board. Add a small DOM screen controller for menu and result state. Add match helpers that define selection readiness and round timing so solo and online callers use the same resolution path.

**Tech Stack:** Browser ES modules, HTML, CSS, Node.js built-in test runner, Vite.

## Global Constraints

- Keep the project dependency-free.
- Keep the current canvas match renderer.
- Use the Neon Night color system: dark blue-purple background, cyan primary actions, magenta secondary actions, and gold results.
- Solo bots select at the start of each selection phase.
- Solo selection has no deadline and no countdown.
- Development multiplayer retains the `relay` query parameter.
- The mode lobby shows Online as unavailable until a built-in relay exists.
- Online host rounds use a 30-second deadline.
- The online host resolves when every living player selected a card.

---

## File Structure

| File | Responsibility |
| --- | --- |
| `src/match.js` | Create solo matches, prepare bot selections, expose round readiness, and lock rounds. |
| `src/network.js` | Host 30-second online rounds and resolve immediately when every living player is ready. |
| `src/render.js` | Draw selection status, ready counts, and an online-only countdown. |
| `src/ui.js` | Keep the DOM screen state and invoke app actions from buttons. |
| `src/main.js` | Bootstrap the controller, select screens, and connect existing match and network code. |
| `index.html` | Provide the screen containers and semantic controls. |
| `src/style.css` | Apply the responsive Neon Night layout and control states. |
| `test/match.test.mjs` | Specify solo bot readiness and player-triggered resolution. |
| `test/network.test.mjs` | Specify 30-second online rounds and all-ready resolution. |
| `test/render.test.mjs` | Specify countdown and readiness rendering. |
| `test/ui.test.mjs` | Specify screen transitions and menu actions without browser globals. |
| `test/main.test.mjs` | Specify the retained development relay parsing. |

## Task 1: Define Round Readiness and Solo Timing

**Files:**
- Modify: `src/match.js`
- Test: `test/match.test.mjs`

**Interfaces:**
- Produces: `prepareLocalRound(match): void`, which selects one legal card for every living bot without a selection.
- Produces: `allLivingPlayersReady(game): boolean`, which returns true only when every player with `alive === true` has a `selected` card.
- Changes: `startLocalMatch(seed)` returns `deadline: null` and a prepared bot selection state.
- Changes: `selectLocalCard(match, cardId)` locks the round after a legal player choice when all living players are ready.

- [ ] **Step 1: Write failing solo-timing tests**

```js
test('prepares bot selections without a solo deadline', () => {
  const match = startLocalMatch(4);
  assert.equal(match.deadline, null);
  assert.equal(match.game.players[0].selected, null);
  assert.equal(match.game.players.slice(1).every((player) => player.selected), true);
});

test('locks a solo round after the player selects a card', () => {
  const match = startLocalMatch(4);
  const card = match.game.players[0].hand[0];
  assert.equal(selectLocalCard(match, card.id), true);
  assert.equal(match.game.phase, 'resolve');
});

test('reports ready only when every living player selected a card', () => {
  const match = startLocalMatch(4);
  assert.equal(allLivingPlayersReady(match.game), false);
  selectCard(match.game, 0, match.game.players[0].hand[0].id);
  assert.equal(allLivingPlayersReady(match.game), true);
});
```

- [ ] **Step 2: Run the match tests to verify failure**

Run: `npm test -- test/match.test.mjs`

Expected: FAIL because `allLivingPlayersReady` is not exported and the local match still has a deadline.

- [ ] **Step 3: Add the minimal readiness helpers**

```js
export function allLivingPlayersReady(game) {
  return game.players.every((player) => !player.alive || player.selected);
}

export function prepareLocalRound(match) {
  for (const player of match.game.players) {
    if (player.kind === 'bot' && player.alive && !player.selected) {
      selectCard(match.game, player.id, chooseRandomCard(match.game, player.id, match.random));
    }
  }
}
```

Set the solo `deadline` to `null`. Call `prepareLocalRound(match)` after creating a match and after post-reveal cleanup. After a successful human selection, call `lockRound(match)` only when `allLivingPlayersReady(match.game)` is true.

- [ ] **Step 4: Run the match tests to verify success**

Run: `npm test -- test/match.test.mjs`

Expected: PASS.

- [ ] **Step 5: Run all rule tests**

Run: `npm test`

Expected: PASS.

## Task 2: Enforce 30-Second Authoritative Online Rounds

**Files:**
- Modify: `src/network.js`
- Test: `test/network.test.mjs`

**Interfaces:**
- Consumes: `allLivingPlayersReady(game)` from `src/match.js`.
- Produces: `onlineRoundMs` exported as `30000`.
- Changes: `createHost(hostId, send, seed).receive(message)` resolves a legal choice immediately when all living players are ready.
- Changes: `createHost(hostId, send, seed).tick(now)` resolves missing selections only after the 30-second deadline.

- [ ] **Step 1: Write failing online timing tests**

```js
test('the host gives online players 30 seconds to choose', () => {
  const host = readyHost(7);
  const beforeDeadline = Date.now() + 29999;
  assert.equal(host.tick(beforeDeadline), false);
  assert.equal(host.tick(Infinity), true);
});

test('the host resolves immediately when every living player is ready', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.game().players.forEach((player) => host.receive({
    type: 'choice', playerId: player.id, cardId: player.hand[0].id
  }));
  assert.equal(decodeMessage(messages.at(-1)).state.phase, 'resolve');
});
```

Define `readyHost(seed)` in the test file. It queues four players and returns the host.

- [ ] **Step 2: Run the network tests to verify failure**

Run: `npm test -- test/network.test.mjs`

Expected: FAIL because the current deadline is five seconds and choices only publish state.

- [ ] **Step 3: Implement the 30-second and all-ready paths**

```js
export const onlineRoundMs = 30000;

function publishRoundState(send, game) {
  send(game.phase === 'finished' ? `x,${game.winners.join('.')}` : encodeState(game));
}
```

Create online matches with `deadline: Date.now() + onlineRoundMs`. After `selectCard()` accepts a choice, call `lockRound(match)` and `publishRoundState(send, game)` when `allLivingPlayersReady(game)` returns true. Keep the existing deadline fallback in `tick()` for incomplete rounds.

- [ ] **Step 4: Run the network tests to verify success**

Run: `npm test -- test/network.test.mjs`

Expected: PASS.

- [ ] **Step 5: Run all rule tests**

Run: `npm test`

Expected: PASS.

## Task 3: Render Selection State Without a Solo Countdown

**Files:**
- Modify: `src/render.js`
- Test: `test/render.test.mjs`

**Interfaces:**
- Consumes: `match.isOnline`, `match.deadline`, and `match.game.players`.
- Produces: an online center label in the form `READY <ready>/<living> · <seconds>`.
- Produces: a solo center label `CHOOSE A CARD`.

- [ ] **Step 1: Write failing renderer tests**

```js
test('shows a prompt instead of a countdown for solo selection', () => {
  const { canvas, calls } = fakeCanvas();
  createRenderer(canvas).draw({
    isOnline: false,
    game: { players: Array.from({ length: 4 }, () => ({ alive: true, life: 8, hand: [] })), events: [] },
    deadline: null
  });
  assert.ok(calls.text.includes('CHOOSE A CARD'));
  assert.equal(calls.text.some((value) => /\d+\.\d/.test(value)), false);
});

test('shows online readiness and a countdown', () => {
  const { canvas, calls } = fakeCanvas();
  createRenderer(canvas).draw({
    isOnline: true,
    game: { players: [{ alive: true, selected: {}, life: 8, hand: [] }, { alive: true, selected: null, life: 8, hand: [] }, { alive: false, selected: null, life: 0, hand: [] }, { alive: true, selected: {}, life: 8, hand: [] }], events: [] },
    deadline: Date.now() + 30000
  });
  assert.ok(calls.text.some((value) => value.startsWith('READY 2/3')));
});
```

Use the existing fake canvas helper and adjust it to store `fillText()` values in `calls.text`.

- [ ] **Step 2: Run the renderer tests to verify failure**

Run: `npm test -- test/render.test.mjs`

Expected: FAIL because the renderer always subtracts `Date.now()` from `deadline`.

- [ ] **Step 3: Implement selection labels**

```js
function selectionLabel(match, now) {
  if (!match.isOnline) return 'CHOOSE A CARD';
  const living = match.game.players.filter((player) => player.alive).length;
  const ready = match.game.players.filter((player) => player.alive && player.selected).length;
  const seconds = Math.max(0, (match.deadline - now) / 1000).toFixed(1);
  return `READY ${ready}/${living} · ${seconds}`;
}
```

Use `selectionLabel(match, Date.now())` only when no resolution event is active. Keep `RESOLVING` during event playback.

- [ ] **Step 4: Run the renderer tests to verify success**

Run: `npm test -- test/render.test.mjs`

Expected: PASS.

## Task 4: Add Testable Screen State Management

**Files:**
- Create: `src/ui.js`
- Create: `test/ui.test.mjs`

**Interfaces:**
- Produces: `createScreenController({ onStartSolo, onOpenHelp, onReturnMenu, onReplay }): { screen(), show(name), startSolo(), openHelp(), returnMenu(), replay() }`.
- The controller accepts only `title`, `mode`, `match`, `result`, and `help` screen names.
- `startSolo()` changes to `match` before it invokes `onStartSolo()`.

- [ ] **Step 1: Write failing controller tests**

```js
test('opens the mode lobby from the title screen', () => {
  const controller = createScreenController({});
  controller.show('mode');
  assert.equal(controller.screen(), 'mode');
});

test('starts solo play from the mode lobby', () => {
  let starts = 0;
  const controller = createScreenController({ onStartSolo: () => { starts += 1; } });
  controller.show('mode');
  controller.startSolo();
  assert.equal(controller.screen(), 'match');
  assert.equal(starts, 1);
});

test('returns to the title screen from the result screen', () => {
  let returned = 0;
  const controller = createScreenController({ onReturnMenu: () => { returned += 1; } });
  controller.show('result');
  controller.returnMenu();
  assert.equal(controller.screen(), 'title');
  assert.equal(returned, 1);
});
```

- [ ] **Step 2: Run the controller tests to verify failure**

Run: `npm test -- test/ui.test.mjs`

Expected: FAIL because `src/ui.js` does not exist.

- [ ] **Step 3: Implement the screen controller**

```js
const screens = new Set(['title', 'mode', 'match', 'result', 'help']);

export function createScreenController(actions = {}) {
  let current = 'title';
  const show = (screen) => {
    if (!screens.has(screen)) throw new Error(`Unknown screen: ${screen}`);
    current = screen;
  };
  return {
    screen: () => current,
    show,
    startSolo() { show('match'); actions.onStartSolo?.(); },
    openHelp() { show('help'); actions.onOpenHelp?.(); },
    returnMenu() { show('title'); actions.onReturnMenu?.(); },
    replay() { show('match'); actions.onReplay?.(); }
  };
}
```

- [ ] **Step 4: Run the controller tests to verify success**

Run: `npm test -- test/ui.test.mjs`

Expected: PASS.

## Task 5: Build the Neon Night Menu and Result Interface

**Files:**
- Modify: `index.html`
- Modify: `src/style.css`
- Modify: `src/main.js`
- Modify: `test/main.test.mjs`

**Interfaces:**
- Consumes: `createScreenController()` from `src/ui.js`.
- Consumes: `startLocalMatch()`, `selectLocalCard()`, `advanceReveal()`, and `lockRound()` from `src/match.js`.
- Produces: `renderScreen(screen)` in `src/main.js`, which toggles a `hidden` attribute for each `[data-screen]` section.
- Produces: a disabled Online card with the label `COMING SOON`.

- [ ] **Step 1: Write failing UI bootstrap tests**

```js
test('keeps a supplied development relay URL available', () => {
  assert.deepEqual(onlineSettings('?relay=wss%3A%2F%2Frelay.example'), { relayUrl: 'wss://relay.example' });
});

test('does not infer an online relay from an empty query string', () => {
  assert.equal(onlineSettings(''), null);
});
```

Keep these tests while moving bootstrap code into small functions. Add a DOM-level test only if the project provides a fake document helper; do not add a DOM dependency.

- [ ] **Step 2: Run the bootstrap tests to verify the intended refactor boundary**

Run: `npm test -- test/main.test.mjs`

Expected: PASS before the refactor. Treat this as a regression guard because the relay behavior already exists.

- [ ] **Step 3: Replace the fixed controls with semantic screen markup**

Create sections with `data-screen="title"`, `data-screen="mode"`, `data-screen="help"`, `data-screen="match"`, and `data-screen="result"`. Include these controls:

```html
<button type="button" data-action="open-mode">PLAY</button>
<button type="button" data-action="start-solo">SOLO<br><span>VS BOTS</span></button>
<button type="button" disabled aria-disabled="true">ONLINE<br><span>COMING SOON</span></button>
<button type="button" data-action="open-help">HOW TO PLAY</button>
<button type="button" data-action="replay">PLAY AGAIN</button>
<button type="button" data-action="main-menu">MAIN MENU</button>
```

Keep the canvas inside the match section. Give the result heading an element with `data-result-heading` and the summary an element with `data-result-summary`.

- [ ] **Step 4: Add the Neon Night stylesheet**

Use CSS custom properties and the existing responsive canvas sizing:

```css
:root{--night:#08101f;--violet:#160b2f;--cyan:#63f7ff;--magenta:#ff4fd8;--gold:#ffdf4d;--ink:#d8faff}
[hidden]{display:none!important}.screen{width:min(100%,960px);min-height:100vh;padding:24px;display:grid;place-items:center;background:linear-gradient(135deg,var(--violet),var(--night));color:var(--ink)}
.mode-card:focus-visible,.action:focus-visible{outline:3px solid var(--gold);outline-offset:4px}.mode-card[disabled]{opacity:.5;cursor:not-allowed}
```

Style the mode cards, centered result panel, status header, and canvas container. Preserve the canvas maximum dimensions.

- [ ] **Step 5: Wire screen actions and results in `src/main.js`**

Instantiate the screen controller. Make `renderScreen()` set `hidden` on all screens except the selected screen. Start a fresh local match inside `onStartSolo` and `onReplay`. Display the match screen during solo play. When local `game.phase === 'finished'`, calculate the result from `game.winners` and `playerId`, update `data-result-heading` and `data-result-summary`, then show `result`. Preserve `onlineSettings()` and its query-string connection behavior for development.

- [ ] **Step 6: Run UI and bootstrap tests**

Run: `npm test -- test/ui.test.mjs test/main.test.mjs`

Expected: PASS.

- [ ] **Step 7: Run the complete test suite and create the production archive**

Run: `npm test; npm run build`

Expected: all tests pass and the archive stays within the js13k size limit.

## Plan Review

- Screen-state UI: Task 4 and Task 5.
- Neon Night visual system and mode lobby: Task 5.
- Solo immediate bot selection and no timer: Task 1 and Task 3.
- Thirty-second multiplayer and all-ready resolution: Task 2 and Task 3.
- Result screen and replay/menu actions: Task 4 and Task 5.
- Deferred built-in relay and disabled online card: Task 5.
- Existing development relay query path: Task 5.

The plan has no undefined interfaces. The plan adds no package dependency and preserves existing multiplayer development access.
