# Rainbow Showdown

A four-player card game for js13kGames 2026.

## Rules

[docs/ComprehensiveRules.md](docs/ComprehensiveRules.md) and [docs/CardList.md](docs/CardList.md) are the authoritative gameplay rules.

Offline mode uses one local player and three random bots. Online mode uses public four-player matchmaking with a host-authoritative match state.

## Quickstart

Install the development tools:

```text
npm install
```

Start the local game preview:

```text
npm run dev
```

Open the local URL shown by Vite in a browser.

## Online mode

Start with a relay URL to use public four-player matchmaking:

```text
http://localhost:5173/?relay=wss%3A%2F%2Frelay.example
```

Replace `wss://relay.example` with the relay URL from the js13k submission page. The game imports PartySocket only in online mode.

## Tests

Run the game-rule tests:

```text
npm run test
```

## Submission build

Create the js13k entry archive:

```text
npm run build
```

The command creates `dist/entry.zip`. The build fails if the ZIP is larger than 13,312 bytes or does not contain root-level `index.html`.

The test suite builds the archive and checks that it contains only root-level `index.html`.

## Submission requirements

- Keep the ZIP at 13,312 bytes or less.
- Keep `index.html` at the ZIP root.
- Keep the source readable on GitHub.
- Check the game in current Chrome before submission.
- The Online category permits the hosted PartySocket helper.

## Release evidence

- Automated tests: 83 passing.
- Archive size: 6,752 bytes.
- Browser smoke test: Chrome canvas and mode controls loaded with no console errors.

For the Online category, configure the relay URL provided by the js13k submission page. The game imports the allowed hosted PartySocket helper only for multiplayer.
