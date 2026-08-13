export const CARD_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet', 'Unicorn'];

const definitions = [
  ['Red', 5, 'left'],
  ['Orange', 4, 'right'],
  ['Yellow', 3, 'across'],
  ['Green', 2, 'self'],
  ['Blue', 1, 'all'],
  ['Indigo', 4, 'left'],
  ['Violet', 3, 'right'],
  ['Unicorn', 6, 'self']
];

export function createDeck() {
  return definitions.flatMap(([name, speed, target], type) =>
    Array.from({ length: 4 }, (_, copy) => ({
      id: type * 4 + copy,
      name,
      speed,
      target,
      effect: null
    }))
  );
}
