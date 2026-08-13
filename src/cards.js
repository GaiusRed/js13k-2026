export const CARD_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet', 'Unicorn'];

const definitions = [
  ['Red', 5, [{ type: 'damage', target: 'left', amount: 1 }]],
  ['Orange', 4, [{ type: 'damage', target: 'right', amount: 1 }]],
  ['Yellow', 3, [{ type: 'tag', target: 'left', tag: 'Weaken', rounds: 2 }]],
  ['Green', 2, [{ type: 'heal', target: 'self', amount: 1 }]],
  ['Blue', 1, [{ type: 'damage', target: 'all', amount: 1 }]],
  ['Indigo', 4, [{ type: 'damage', target: 'left', amount: 1 }]],
  ['Violet', 3, [{ type: 'damage', target: 'right', amount: 1 }]],
  ['Unicorn', 6, [
    { type: 'damage', target: 'left', amount: 1 },
    { type: 'damageIfTag', target: 'left', tag: 'Weaken', amount: 3 }
  ]]
];

export function createDeck() {
  return definitions.flatMap(([name, speed, effects], type) =>
    Array.from({ length: 4 }, (_, copy) => ({
      id: type * 4 + copy,
      name,
      speed,
      effects
    }))
  );
}
