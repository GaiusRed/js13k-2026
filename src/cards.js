export const CARD_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet', 'Unicorn'];

const definitions = [
  ['Red', 8, [
    { type: 'damage', target: 'right', amount: 2 },
    { type: 'ifOwnerTag', target: 'right', tag: 'Infused', present: true, then: [{ type: 'damage', amount: 2 }] },
    { type: 'setTag', target: 'self', tag: 'Infused', rounds: 4 }
  ]],
  ['Orange', 7, [
    { type: 'damage', target: 'right', amount: 1 },
    { type: 'ifTag', target: 'right', tag: 'Infused', present: true, then: [{ type: 'damage', amount: 3 }] },
    { type: 'ifTag', target: 'self', tag: 'Infused', present: true, then: [{ type: 'removeTag', tag: 'Infused' }] }
  ]],
  ['Yellow', 6, [
    { type: 'damage', target: 'all', amount: 1 },
    { type: 'ifTag', target: 'self', tag: 'Infused', present: true, then: [{ type: 'heal', amount: 2 }] }
  ]],
  ['Green', 5, [
    { type: 'ifTag', target: 'self', tag: 'Marked', present: true, then: [{ type: 'removeTag', tag: 'Marked' }] },
    { type: 'setTag', target: 'left', tag: 'Marked', rounds: 4 }
  ]],
  ['Blue', 4, [
    { type: 'damage', target: 'left', amount: 1 },
    { type: 'ifTag', target: 'left', tag: 'Marked', present: true, then: [{ type: 'sequence', then: [{ type: 'damage', amount: 3 }, { type: 'removeTag', tag: 'Marked' }] }] },
    { type: 'ifTag', target: 'self', tag: 'Focused', present: false, then: [{ type: 'setTag', tag: 'Focused', rounds: 2 }] }
  ]],
  ['Indigo', 3, [
    { type: 'heal', target: 'self', amount: 1 },
    { type: 'ifTag', target: 'self', tag: 'Focused', present: true, then: [{ type: 'sequence', then: [{ type: 'heal', amount: 2 }, { type: 'removeTag', tag: 'Focused' }] }] },
    { type: 'removeTag', target: 'all', tag: 'Focused' }
  ]],
  ['Violet', 2, [
    { type: 'ifTag', target: 'all', tag: 'Infused', present: true, then: [{ type: 'sequence', then: [{ type: 'damage', amount: 3 }, { type: 'removeTag', tag: 'Infused' }] }] },
    { type: 'ifTag', target: 'all', tag: 'Marked', present: true, then: [{ type: 'sequence', then: [{ type: 'damage', amount: 3 }, { type: 'removeTag', tag: 'Marked' }] }] },
    { type: 'ifTag', target: 'self', tag: 'Focused', present: true, then: [{ type: 'sequence', then: [{ type: 'heal', amount: 2 }, { type: 'removeTag', tag: 'Focused' }] }] }
  ]],
  ['Unicorn', 1, [
    { type: 'ifTag', target: 'self', tag: 'Focused', present: true, then: [{ type: 'sequence', then: [{ type: 'heal', amount: 2 }, { type: 'removeTag', tag: 'Focused' }] }] },
    { type: 'damageTagDuration', target: 'all' },
    { type: 'removeAllTags', target: 'all' },
    { type: 'setTag', target: 'all', tag: 'Infused', rounds: 2 },
    { type: 'setTag', target: 'all', tag: 'Marked', rounds: 2 },
    { type: 'setTag', target: 'all', tag: 'Focused', rounds: 2 }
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
