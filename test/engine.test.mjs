import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from '../src/engine.js';

test('creates a 32-card deck and gives every player four cards', () => {
  const game = createGame(7, ['human', 'bot', 'bot', 'bot']);
  assert.equal(game.players.length, 4);
  assert.deepEqual(game.players.map((player) => player.hand.length), [4, 4, 4, 4]);
  assert.equal(game.deck.length, 16);
  assert.deepEqual(game.players.map((player) => player.life), [8, 8, 8, 8]);
});
