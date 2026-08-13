import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, finishIfNoCards, nextAliveLeft, resolveRound } from '../src/engine.js';

test('skips defeated players when finding the target on the left', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[3].alive = false;
  assert.equal(nextAliveLeft(game, 0), 2);
});

test('ends immediately when one survivor remains', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[1].life = 0;
  game.players[2].life = 0;
  game.players[3].life = 0;
  resolveRound(game, 12);
  assert.equal(game.phase, 'finished');
  assert.deepEqual(game.winners, [0]);
});

test('awards shared victory for equal life totals after deck exhaustion', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.deck = [];
  game.players.forEach((player, index) => {
    player.hand = [];
    player.life = index < 2 ? 6 : 4;
  });
  finishIfNoCards(game);
  assert.equal(game.phase, 'finished');
  assert.deepEqual(game.winners, [0, 1]);
});
