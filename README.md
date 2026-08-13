# Rainbow Showdown

A four-player card game for js13kGames 2026.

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

For the Online category, configure the relay URL provided by the js13k submission page. The game imports the allowed hosted PartySocket helper only for multiplayer.
