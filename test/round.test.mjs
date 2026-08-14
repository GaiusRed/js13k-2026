import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, drawOnePerSurvivor, finishIfNoCards, nextAliveLeft, resolveRound, selectCard } from '../src/engine.js';

function selectOnly(game, playerId, name) {
  const card = [...game.deck, ...game.players.flatMap((player) => player.hand)].find((item) => item.name === name);
  game.players[playerId].hand = [card];
  assert.equal(selectCard(game, playerId, card.id), true);
}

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

test('ends as a draw when no survivors remain', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players.forEach((player) => { player.life = 1; });
  selectOnly(game, 0, 'Yellow');
  resolveRound(game, 2);
  assert.equal(game.phase, 'finished');
  assert.deepEqual(game.winners, []);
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

test('Red damages its right target and refreshes Infused', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].tags = [{ name: 'Infused', rounds: 1 }];
  selectOnly(game, 0, 'Red');
  resolveRound(game, 2);
  assert.equal(game.players[1].life, 4);
  assert.deepEqual(game.players[0].tags, [{ name: 'Infused', rounds: 4 }]);
  assert.equal(game.events[1].effectText, 'IF INFUSED');
});

test('Orange uses Infused on its target and removes its own Infused', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].tags = [{ name: 'Infused', rounds: 2 }];
  game.players[1].tags = [{ name: 'Infused', rounds: 2 }];
  selectOnly(game, 0, 'Orange');
  resolveRound(game, 2);
  assert.equal(game.players[1].life, 4);
  assert.deepEqual(game.players[0].tags, []);
});

test('Yellow damages all players and heals an Infused owner', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].tags = [{ name: 'Infused', rounds: 2 }];
  selectOnly(game, 0, 'Yellow');
  resolveRound(game, 2);
  assert.deepEqual(game.players.map((player) => player.life), [9, 7, 7, 7]);
  assert.deepEqual(game.events[0].targetIds, [0, 1, 2, 3]);
});

test('does not resolve a selected card after its owner is eliminated', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[1].life = 2;
  selectOnly(game, 0, 'Red');
  selectOnly(game, 1, 'Orange');
  resolveRound(game, 2);
  assert.equal(game.players[1].alive, false);
  assert.equal(game.events.some((event) => event.ownerId === 1), false);
});

test('stops the current card when its owner is eliminated by an earlier effect', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].life = 1;
  game.players[0].tags = [{ name: 'Infused', rounds: 2 }];
  selectOnly(game, 0, 'Yellow');
  resolveRound(game, 2);
  assert.equal(game.players[0].life, 0);
  assert.equal(game.players[0].alive, false);
  assert.equal(game.events.length, 1);
});

test('Green clears Marked from its owner and adds Marked to its left target', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].tags = [{ name: 'Marked', rounds: 2 }];
  selectOnly(game, 0, 'Green');
  resolveRound(game, 2);
  assert.deepEqual(game.players[0].tags, []);
  assert.deepEqual(game.players[3].tags, [{ name: 'Marked', rounds: 4 }]);
});

test('Blue consumes Marked from its left target and gains Focused', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[3].tags = [{ name: 'Marked', rounds: 4 }];
  selectOnly(game, 0, 'Blue');
  resolveRound(game, 2);
  assert.equal(game.players[3].life, 4);
  assert.deepEqual(game.players[3].tags, []);
  assert.deepEqual(game.players[0].tags, [{ name: 'Focused', rounds: 2 }]);
});

test('Indigo uses Focused for extra healing and removes Focused from all players', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].life = 4;
  game.players[0].tags = [{ name: 'Focused', rounds: 2 }];
  game.players[1].tags = [{ name: 'Focused', rounds: 2 }];
  selectOnly(game, 0, 'Indigo');
  resolveRound(game, 2);
  assert.equal(game.players[0].life, 7);
  assert.deepEqual(game.players.map((player) => player.tags), [[], [], [], []]);
});

test('Violet resolves Infused, Marked, and Focused checks in order', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].life = 4;
  game.players[0].tags = [{ name: 'Focused', rounds: 2 }];
  game.players[1].tags = [{ name: 'Infused', rounds: 2 }];
  game.players[2].tags = [{ name: 'Marked', rounds: 4 }];
  selectOnly(game, 0, 'Violet');
  resolveRound(game, 2);
  assert.equal(game.players[0].life, 6);
  assert.equal(game.players[1].life, 5);
  assert.equal(game.players[2].life, 5);
  assert.deepEqual(game.players.map((player) => player.tags), [[], [], [], []]);
});

test('Unicorn damages each target by total tag duration then replaces all tags', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players[0].life = 4;
  game.players[0].tags = [{ name: 'Focused', rounds: 2 }];
  game.players[1].tags = [{ name: 'Infused', rounds: 2 }, { name: 'Marked', rounds: 4 }];
  selectOnly(game, 0, 'Unicorn');
  resolveRound(game, 2);
  assert.equal(game.players[0].life, 6);
  assert.equal(game.players[1].life, 2);
  assert.deepEqual(game.players[1].tags, [
    { name: 'Infused', rounds: 2 },
    { name: 'Marked', rounds: 2 },
    { name: 'Focused', rounds: 2 }
  ]);
});

test('draws one card per surviving player', () => {
  const game = createGame(1, ['human', 'bot', 'bot', 'bot']);
  game.players.forEach((player) => { player.hand = [player.hand[0]]; });
  const deckBefore = game.deck.length;
  drawOnePerSurvivor(game);
  assert.deepEqual(game.players.map((player) => player.hand.length), [2, 2, 2, 2]);
  assert.equal(game.deck.length, deckBefore - 4);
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
