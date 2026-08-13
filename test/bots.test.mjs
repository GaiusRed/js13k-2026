import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseRandomCard } from '../src/bots.js';
import { createGame } from '../src/engine.js';

test('chooses a legal card from the bot hand', () => {
  const game = createGame(7, ['human', 'bot', 'bot', 'bot']);
  const cardId = chooseRandomCard(game, 1, () => 0.99);
  assert.equal(game.players[1].hand.some((card) => card.id === cardId), true);
});

test('returns null for a bot with no cards', () => {
  const game = createGame(7, ['human', 'bot', 'bot', 'bot']);
  game.players[1].hand = [];
  assert.equal(chooseRandomCard(game, 1, () => 0), null);
});
