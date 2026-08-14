# Comprehensive Rules for the Online Entry

## Purpose

Apply the rules in `docs/ComprehensiveRules.md` and `docs/CardList.md` to Rainbow Showdown.

These documents are the absolute source of truth for gameplay. They replace every conflicting rule in earlier game designs. The implementation retains existing behavior that does not conflict with these documents.

## Scope

The game remains a four-player js13kGames Online category entry.

- Offline play has one local human player and three random bots.
- Online play has four human players and public matchmaking.
- The online host owns match state.
- Canvas 2D renders the game table.
- The release ZIP remains at most 13,312 bytes and contains root-level `index.html` only.

## Rule authority and changes

The new rules replace these previous rules:

- `Left`, `Right`, `All`, and `Self` are the only targets. The game removes the `across` target.
- A selected card from an eliminated player does not resolve. The game discards it.
- Each surviving player draws one card during cleanup. The game does not draw hands back to four cards.
- A card has the speed and ordered effect list in `docs/CardList.md`.
- Tags are Infused, Marked, and Focused. A player has at most one tag of each name.
- A new tag of the same name replaces its duration.
- Healing has no stated maximum life value.

## Architecture

The game keeps one deterministic rules engine for offline and online matches.

### Card data

`cards.js` stores the eight card definitions and creates four copies of each card. Each definition stores a name, speed, and ordered effects.

Each effect stores its target and a compact declarative action. Card definitions contain data only. They do not contain card-specific JavaScript functions.

The engine dispatches each action through an effect handler registry. A handler receives the game state, action, owner, and resolved target. The initial action set supports:

- damage and healing;
- gain a tag;
- remove one named tag;
- remove all tags; and
- a condition that checks for a named tag when the action resolves; or
- a sequence that runs nested actions in order.

Conditions hold one or more nested actions. The engine evaluates each condition for each target when that action resolves. It does not evaluate all card conditions before resolution starts.

Tags use generic `{ name, rounds }` values. Tag handlers use the tag name from the action data. Adding a tag does not require a new engine branch. Adding a new effect requires one registered handler and card data that uses its action type.

### Rules engine

`engine.js` manages player state, the shared deck, the discard pile, tags, card selection, card resolution, action dispatch, and winners.

The engine resolves selected cards in descending speed order. It uses the existing shared seeded shuffle to order an equal-speed group.

For `Left` and `Right`, the engine finds the nearest surviving player in that direction. `All` affects every surviving player, including the owner. `Self` affects the owner.

After each effect, the engine clamps life to zero and eliminates every player with zero life. If one player remains alive, the engine ends the game immediately. It discards selected cards from players eliminated before their turn. It does not execute their unresolved effects.

At cleanup, the engine decreases each tag duration for every survivor. It removes tags at zero duration. Then each survivor draws one card when the shared deck has a card.

When the deck has no cards, the game continues with cards in hand. After a cleanup phase with no cards in any surviving hand, the engine ends the game. Survivors with the highest life win. Equal highest life totals produce shared winners.

### Match coordinator

`match.js` retains the five-second planning timer and event display sequence.

At timeout, the coordinator uses the existing seeded random source to select one legal card for each survivor without a selection. Offline bots use the same random selection rule.

The coordinator records each resolution event in order. Each event includes the card owner, the card, the target players, and the applied action. The renderer uses these events for the reveal sequence.

## Online match design

The online host remains authoritative.

1. Each client sends its selected card identifier to the host.
2. The host accepts valid latest selections during the planning phase.
3. At the deadline, the host fills missing selections and resolves the round.
4. The host sends public game state, resolution events, and winners to every client.
5. Clients render host state and do not calculate gameplay results.

The existing public four-player matchmaking remains unchanged. If the host connection closes, the match ends and clients return to matchmaking. The design does not add room codes, bots to online games, reconnection migration, or private state synchronization.

## Interface

The Target Wheel remains the primary layout.

- The local player and readable hand remain at the bottom.
- Opponents show life, hand count, tags, and a face-down selected card before reveal.
- The center shows the countdown, current phase, selected cards, and current resolution action.
- The display removes `Across` labels and target lines.
- The display draws target lines for `Left`, `Right`, `All`, and `Self` actions.
- Every active tag shows its name and current duration.
- The display shows the remaining deck size and shared winners.

The renderer does not decide targets or apply effects. It uses the host or engine state and the recorded action events.

## Error handling

The host ignores a selection when the client has no assigned seat, the phase is not planning, the player is eliminated, or the card is not in that player's hand.

If a client receives invalid state or an unsupported message, it reports the error without changing local game state. If the relay closes, online clients exit the match and return to matchmaking.

## Test requirements

The test suite must cover:

- a 32-card deck with four copies of each card;
- initial four-card draws;
- the speed and ordered effects for every card in `docs/CardList.md`;
- all target rules, including skipped eliminated players;
- seeded equal-speed ordering;
- current-state checks for conditional effects;
- effect handler dispatch and nested action sequences;
- tag gain, replacement, removal, all-tag removal, and decay;
- tag behavior with an arbitrary tag name;
- immediate elimination and discard of unresolved cards from eliminated players;
- immediate one-survivor victory;
- one-card cleanup draws;
- deck-out victories and shared deck-out victories;
- random bot and timeout selections;
- online host selection validation and state broadcasts; and
- ZIP structure and the 13,312-byte size limit.

## Non-goals

This work does not change the game technology, matchmaking model, network transport, canvas layout family, or release build system. It does not add strategies to bots.