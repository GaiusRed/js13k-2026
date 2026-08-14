# Neon Night UI and Round Timing Design

## Goal

Add a Neon Night interface and clear game flow for solo play. Defer the built-in relay and public online menu until a relay address is available. Make solo rounds wait for the player. Make the existing online host use a 30-second limit and resolve when every living player is ready.

## Decisions

- The selected visual direction is Neon Night.
- The selected menu layout is a mode lobby.
- The application uses a screen-state UI around the existing canvas match renderer.
- A built-in relay address is a future feature. The mode lobby shows Online as unavailable.
- Solo bots select at the start of every selection phase.
- Solo rounds do not have a countdown.
- Online rounds use a host-authoritative 30-second deadline.
- The online host resolves immediately when every living player selected a card.

## Screen Structure

The screen controller has these states:

- `title` shows the game name and opens the mode lobby.
- `mode` shows the Solo choice and an unavailable Online choice.
- `online-waiting` shows matchmaking progress for the development relay path.
- `match` shows the canvas board and a menu action.
- `result` shows the completed match.
- `help` explains card selection and round pacing.
- `error` shows online connection failures with retry and menu actions.

The DOM owns screen state, actions, accessibility, and status messages. The existing canvas renderer owns match visuals.

## Visual System

The Neon Night theme uses a dark blue-purple gradient background. Cyan identifies primary actions. Magenta identifies secondary actions. Gold identifies game results. Interactive controls have clear hover, focus, disabled, and pressed states.

The mode lobby presents two mode cards:

- **Solo**: play against bots.
- **Online**: marked as coming soon until a relay address is available.

The result screen shows victory when the local player wins and defeat when the local player loses. It shows a winner list when there is no single local winner. It includes Play Again and Main Menu actions.

## Round Flow

### Solo

1. Start the selection phase.
2. Each bot selects a legal card immediately.
3. The center status reads `Choose a card`.
4. The renderer does not display a countdown.
5. When the player selects a legal card, lock and resolve the round.
6. Play recorded events, then begin the next selection phase or show the result screen.

### Online

1. The host starts each selection phase with a deadline 30 seconds in the future.
2. Each client receives and displays the host deadline and ready state.
3. A player becomes ready after selecting a legal card.
4. If every living player is ready, the host locks and resolves the round immediately.
5. If the deadline expires first, the host assigns legal selections to missing players, then resolves the round.
6. The host broadcasts each event and the next selection state.

## Connection Handling

The mode lobby does not show a relay input. It does not start online matchmaking until a built-in relay address exists. The existing query-string relay path remains available for development and host validation. The online waiting screen can return to the mode lobby. Connection errors show Retry and Main Menu controls. Main Menu closes an active connection before it changes screens.

## Test Plan

Add automated tests for these behaviors:

- Screen changes for title, mode lobby, help, waiting, result, retry, and main menu actions.
- An unavailable Online mode card that does not start matchmaking.
- Solo bots select before the player selects.
- Solo has no deadline and no rendered countdown.
- Solo resolves when the player selects a card.
- Online selection phases last 30 seconds.
- Online resolves immediately after all living players select a card.
- Online resolves at the deadline and fills missing selections.
- Result actions restart the selected mode or return to the title screen.
- Rendered online selection state shows the countdown and ready state.
