# Temporary Card Effects and Resolution Display

## Scope

This change adds temporary effects to all cards. It also makes each resolution step visible.

## Effects

- A card with a `left`, `right`, or `across` target deals 1 damage to its resolved target.
- A card with an `all` target deals 1 damage to every alive player. This includes the card owner.
- A card with a `self` target heals its owner by 1 life.
- Healing has no maximum life value.

## Resolution

The game resolves one card at a time in descending speed order. Equal-speed cards use the existing shared random order.

The game shows each action for about 700 ms before it resolves the next card. The active action identifies the card, its owner, its targets, and its effect.

## Target Wheel Display

The Target Wheel shows one action at a time.

- The card owner has an `ACTING` label.
- Each affected player has a `TARGET` label.
- A bright line connects the owner to each target.
- An `all` card draws one line from the owner to every alive player.

## Rules

The game evaluates defeat after each resolved effect. It ends immediately when one survivor remains. Cards already selected still resolve when their owner is defeated earlier in the round.
