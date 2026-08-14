# Bot Observation and Result Dialog Design

## Goal

Let a solo match continue after the human player loses. Keep the final battlefield visible when the match ends.

## Behavior

- A human player is player `0`.
- When player `0` is defeated, the game remains on the match screen.
- Living bots select cards and resolve their rounds automatically.
- The game pauses for 2 seconds after each bot-only round.
- The pause starts after the current round reveal ends.
- The game ends when one player remains or the deck-out rules select winners.
- The game does not show a result while bot-only play continues.

## Match State

- Local matches use `botRoundDeadline` for the next bot-only round.
- `cleanupRound()` sets `botRoundDeadline` to the current time plus 2,000 milliseconds when player `0` is defeated.
- The main render loop locks a local round when `botRoundDeadline` expires.
- The existing human-selection flow remains unchanged while player `0` is alive.

## Result Dialog

- The match screen remains visible after the match finishes.
- A result overlay appears above the canvas.
- The overlay darkens the battlefield without hiding it.
- The dialog title is `VICTORY` when player `0` wins. Otherwise it is `DEFEAT`.
- The dialog identifies the winner or winners.
- The dialog lists each player and final life total.
- `PLAY AGAIN` starts a new solo match.
- `MAIN MENU` returns to the title screen.

## Testing

- Add a match test that verifies the bot-only round waits for 2 seconds before it locks.
- Add a match test that verifies bots continue until the match finishes.
- Add a UI test that verifies a result dialog overlays the match screen.
- Run the full test suite and the production build.
