import assert from 'node:assert/strict';
import test from 'node:test';
import { createDeck } from '../src/cards.js';
import { applyAction, createGame } from '../src/engine.js';

test('creates a 32-card deck and gives every player four cards', () => {
  const game = createGame(7, ['human', 'bot', 'bot', 'bot']);
  assert.equal(game.players.length, 4);
  assert.deepEqual(game.players.map((player) => player.hand.length), [4, 4, 4, 4]);
  assert.equal(game.deck.length, 16);
  assert.deepEqual(game.players.map((player) => player.life), [8, 8, 8, 8]);
});

test('defines the authoritative, data-only card catalog', () => {
  const deck = createDeck();
  assert.equal(deck.every((card) => Array.isArray(card.effects)), true);
  assert.equal(deck.every((card) => card.effects.every((effect) => effect.target !== 'across')), true);
  assert.deepEqual(Object.fromEntries([...new Set(deck.map((card) => card.name))].map((name) => [name, deck.find((card) => card.name === name).speed])), {
    Red: 8,
    Orange: 7,
    Yellow: 6,
    Green: 5,
    Blue: 4,
    Indigo: 3,
    Violet: 2,
    Unicorn: 1
  });
  assert.deepEqual(deck.find((card) => card.name === 'Red').effects, [
    { type: 'damage', target: 'right', amount: 2 },
    { type: 'ifOwnerTag', target: 'right', tag: 'Infused', present: true, then: [{ type: 'damage', amount: 2 }] },
    { type: 'setTag', target: 'self', tag: 'Infused', rounds: 4 }
  ]);
  assert.deepEqual(deck.find((card) => card.name === 'Unicorn').effects, [
    { type: 'ifTag', target: 'self', tag: 'Focused', present: true, then: [{ type: 'sequence', then: [{ type: 'heal', amount: 2 }, { type: 'removeTag', tag: 'Focused' }] }] },
    { type: 'damageTagDuration', target: 'all' },
    { type: 'removeAllTags', target: 'all' },
    { type: 'setTag', target: 'all', tag: 'Infused', rounds: 2 },
    { type: 'setTag', target: 'all', tag: 'Marked', rounds: 2 },
    { type: 'setTag', target: 'all', tag: 'Focused', rounds: 2 }
  ]);
});

test('replaces a tag duration without creating a duplicate', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].tags = [{ name: 'Infused', rounds: 4 }];
  applyAction(game, { type: 'setTag', tag: 'Infused', rounds: 2 }, 0, 0);
  assert.deepEqual(game.players[0].tags, [{ name: 'Infused', rounds: 2 }]);
});

test('runs nested actions only when their tag condition matches', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[1].tags = [{ name: 'Custom', rounds: 3 }];
  applyAction(game, {
    type: 'ifTag', tag: 'Custom', present: true,
    then: [{ type: 'sequence', then: [{ type: 'damage', amount: 2 }, { type: 'removeTag', tag: 'Custom' }] }]
  }, 0, 1);
  assert.equal(game.players[1].life, 6);
  assert.deepEqual(game.players[1].tags, []);
});
