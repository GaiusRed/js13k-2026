# Card Effects and Tags Design

## Scope

This change replaces the temporary single-effect card model. Cards use a list of effects. The game supports player tags with round counters.

## Target Rules

Cards can target only `self`, `left`, `right`, or `all`. The game removes the `across` target rule.

## Card Model

Each card has a `name`, `speed`, and `effects` list. Each effect declares its target.

```js
{
  name: 'Yellow',
  speed: 3,
  effects: [{ type: 'tag', target: 'left', tag: 'Weaken', rounds: 2 }]
}
```

## Tags

Players store tag objects such as `{ name: 'Weaken', rounds: 2 }`.

At the beginning of every new round, the game reduces each tag counter by 1. The game removes a tag when its counter reaches 0.

## Effects

- Red deals 1 damage to Left.
- Orange deals 1 damage to Right.
- Yellow adds `Weaken` for 2 rounds to Left.
- Green heals 1 to Self.
- Blue deals 1 damage to All.
- Indigo deals 1 damage to Left.
- Violet deals 1 damage to Right.
- Unicorn targets Left. It deals 1 damage. Then it deals 3 additional damage if Left has `Weaken`.

The game resolves listed effects in order. A conditional effect checks tags when it resolves.
