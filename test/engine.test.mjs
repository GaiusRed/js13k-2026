import assert from 'node:assert/strict';
import test from 'node:test';
import { createDeck } from '../src/cards.js';
import { createGame } from '../src/engine.js';

test('creates a 32-card deck and gives every player four cards', () => {
  const game = createGame(7, ['human', 'bot', 'bot', 'bot']);
  assert.equal(game.players.length, 4);
  assert.deepEqual(game.players.map((player) => player.hand.length), [4, 4, 4, 4]);
  assert.equal(game.deck.length, 16);
  assert.deepEqual(game.players.map((player) => player.life), [8, 8, 8, 8]);
});

test('defines ordered effect lists without across targeting', () => {
  const deck = createDeck();
  assert.equal(deck.every((card) => Array.isArray(card.effects)), true);
  assert.equal(deck.every((card) => card.effects.every((effect) => effect.target !== 'across')), true);
  assert.deepEqual(deck.find((card) => card.name === 'Unicorn').effects, [
    { type: 'damage', target: 'left', amount: 1 },
    { type: 'damageIfTag', target: 'left', tag: 'Weaken', amount: 3 }
  ]);
});
