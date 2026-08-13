import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, finishIfNoCards, nextAliveLeft, resolveRound, selectCard } from '../src/engine.js';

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

test('deals one damage to a directional target', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const card = game.players[0].hand.find((item) => item.effects[0].target === 'left');
  selectCard(game, 0, card.id);
  resolveRound(game, 2);
  assert.equal(game.players[3].life, 7);
});

test('heals one life for a self-targeted card', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const card = game.players[0].hand.find((item) => item.effects[0].target === 'self');
  game.players[0].life = 7;
  selectCard(game, 0, card.id);
  resolveRound(game, 2);
  assert.equal(game.players[0].life, 8);
});

test('all-target cards damage every alive player', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const card = game.deck.find((item) => item.effects[0].target === 'all');
  game.players[0].hand = [card];
  selectCard(game, 0, card.id);
  resolveRound(game, 2);
  assert.deepEqual(game.players.map((player) => player.life), [7, 7, 7, 7]);
  assert.deepEqual(game.events[0].targetIds, [0, 1, 2, 3]);
});

test('resolves a selected card after its owner is defeated', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const orange = game.deck.find((item) => item.name === 'Orange');
  const blue = game.deck.find((item) => item.name === 'Blue');
  game.players[0].hand = [orange];
  game.players[1].hand = [blue];
  game.players[1].life = 1;
  selectCard(game, 0, orange.id);
  selectCard(game, 1, blue.id);
  resolveRound(game, 2);
  assert.deepEqual(game.events.map((event) => event.ownerId), [0, 1]);
});

test('adds Weaken for two rounds to the targeted player', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const yellow = game.deck.find((item) => item.name === 'Yellow');
  game.players[0].hand = [yellow];
  selectCard(game, 0, yellow.id);
  resolveRound(game, 2);
  assert.deepEqual(game.players[3].tags, [{ name: 'Weaken', rounds: 2 }]);
});

test('Unicorn deals bonus damage to a weakened target', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  const unicorn = game.deck.find((item) => item.name === 'Unicorn');
  game.players[0].hand = [unicorn];
  game.players[3].tags = [{ name: 'Weaken', rounds: 2 }];
  selectCard(game, 0, unicorn.id);
  resolveRound(game, 2);
  assert.equal(game.players[3].life, 4);
});

test('uses the same order for equal speeds with the same tie seed', () => {
  const resolve = () => {
    const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
    const red = game.deck.filter((item) => item.name === 'Red');
    game.players[0].hand = [red[0]];
    game.players[1].hand = [red[1]];
    selectCard(game, 0, red[0].id);
    selectCard(game, 1, red[1].id);
    resolveRound(game, 9);
    return game.events.map((event) => event.ownerId);
  };
  assert.deepEqual(resolve(), resolve());
});
