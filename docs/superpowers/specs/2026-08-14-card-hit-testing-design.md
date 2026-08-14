# Card Hit Testing Design

## Goal

Make every visible area of a hand card select that card.

## Scope

Change the canvas click calculation in the renderer. Do not change card drawing, game rules, or the DOM structure.

## Design

The renderer draws cards in 80-pixel slots. Each card starts 34 pixels before its slot center. The click calculation will use the same first-card left edge as the drawing calculation. This makes the complete card rectangle map to its card index.

The change uses the current hand length. It adds no helper functions, markup, or runtime dependencies. This keeps the shipped entry small.

## Tests

Add renderer tests for these cases:

- A click on the left half of the first card reports index 0.
- A click on the left half of the second card reports index 1.

Run the renderer test file, the full test suite, the production build, and the Playwright browser reproduction.

## Zero-Event Finish Handling

When a round starts with one living player, the engine finishes the game without creating a playback event. The match will mark playback as finished when no active event exists. The existing result-dialog condition will then show the winner without new UI code.

Add a match test for this state. Keep the change to the existing playback-state assignment so the shipped entry remains small.
