# js13k Online Card Game Design

## Goal

Create a four-player card game for js13kGames 2026. The game must work offline with bots and online with four human players.

## Competition constraints

- The game package must be a ZIP file of 13,312 bytes or less.
- The ZIP file must contain `index.html` at the root.
- The game must work after extraction without external game assets.
- The game must work in current Chrome and Firefox without console errors.
- Online play is optional. Offline play must work without a network connection.
- The category relay is a WebSocket service. It does not store game data.

## Technology

- Write the game in vanilla JavaScript.
- Render the table with Canvas 2D.
- Import the js13k-hosted PartySocket helper for the multiplayer relay.
- Use Vite only for development preview.
- Use esbuild for the release bundle.
- Use no runtime library.
- Generate card art and effects with code.

Development dependencies do not enter the submission ZIP. PartySocket is an allowed Online category exception and does not enter the submission ZIP.

## Game setup

- The game has one shared deck.
- The deck has four copies of each card color: Red, Orange, Yellow, Green, Blue, Indigo, Violet, and Unicorn.
- The deck has 32 cards.
- Shuffle the deck at game start.
- Each player starts with 8 life.
- Each player draws four cards at game start.
- Card definitions contain a color, speed, target rule, and effect.
- Card effects are out of scope until a later design pass.

## Modes

### Single player

- One local human player joins three bots.
- A bot selects a random card from its hand.
- A bot does not use strategy.
- If a random card needs a target, use the target rule on the card.

### Multiplayer

- A match has exactly four human players.
- The game uses public matchmaking only.
- The first queued player is the temporary host.
- PartySocket reconnects and buffers relay messages.
- The host owns the match state and sends state updates to clients.
- Clients send their latest selected card to the host.
- If the host disconnects, end the match and return clients to matchmaking.
- Do not implement bots, room codes, or host migration for multiplayer.

## Round sequence

1. Start a five-second countdown.
2. Each active player can select and change one card until the countdown ends.
3. A player does not select a target. The selected card defines its target rule.
4. At timeout, select a random legal card for every player without a selection.
5. Reveal all selected cards at the same time.
6. Resolve cards from highest speed to lowest speed.
7. Randomize an equal-speed group with a shared seeded random value.
8. Apply each card effect in the resulting order.
9. End the game immediately if only one player remains alive.
10. Otherwise, discard the played cards and draw each active hand back to four cards when cards remain in the deck.

## Targeting and defeat rules

- Cards can target the player to the left, the player to the right, the player across, all players, or the card owner.
- A left target is the next alive player counterclockwise from the card owner.
- Skip defeated players while selecting a target.
- If no other player remains alive, the card owner wins immediately.
- Use the grenade rule. A card selected before timeout resolves even if its owner reaches 0 life earlier in the same round.
- Check for a single survivor after each resolved card. End the game as soon as one survivor exists.
- A defeated player does not join later rounds.

## Deck exhaustion

- Do not shuffle the discard pile into a new deck.
- When the shared deck is empty, do not draw cards.
- Continue playing while an active player has cards in hand.
- When all active players have no cards, end the game.
- The highest life total wins.
- Equal highest life totals produce a shared victory.

## Interface

Use the Target Wheel layout.

- Place the local player and their readable hand at the bottom.
- Show only life, hand count, and a face-down card for each opponent.
- Label opponents as Left, Across, and Right.
- Keep a countdown and reveal area in the center.
- Draw target lines from revealed cards to their computed targets.
- Keep the local hand readable on desktop and mobile screens.

## Build commands

- `npm run dev` starts the development preview.
- `npm run test` runs game-rule and package tests.
- `npm run build` creates `dist/entry.zip`.

The release build must:

1. Bundle and minify JavaScript.
2. Inline JavaScript and CSS into `index.html`.
3. Create a ZIP that contains only root-level `index.html`.
4. Check the ZIP byte size.
5. Fail when the ZIP exceeds 13,312 bytes or has an invalid structure.

## Test requirements

Test these behaviors:

- deck creation and initial draws;
- random bot and timeout selections;
- speed ordering and seeded ties;
- grenade-rule resolution;
- left targeting after other players are defeated;
- immediate single-survivor victory;
- deck-exhaustion score victory and shared victory;
- ZIP root structure and byte limit.
