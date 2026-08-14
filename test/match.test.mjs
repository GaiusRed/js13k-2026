import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceReveal, allLivingPlayersReady, lockRound, selectLocalCard, startLocalMatch } from '../src/match.js';

test('prepares bot selections without a solo deadline', () => {
  const match = startLocalMatch(4);
  assert.equal(match.deadline, null);
  assert.equal(match.game.players[0].selected, null);
  assert.equal(match.game.players.slice(1).every((player) => player.selected), true);
});

test('locks a solo round after the player selects a card', () => {
  const match = startLocalMatch(4);
  const card = match.game.players[0].hand[0];
  assert.equal(selectLocalCard(match, card.id), true);
  assert.equal(match.game.phase, 'resolve');
});

test('reports ready only when every living player selected a card', () => {
  const match = startLocalMatch(4);
  assert.equal(allLivingPlayersReady(match.game), false);
  selectLocalCard(match, match.game.players[0].hand[0].id);
  assert.equal(allLivingPlayersReady(match.game), true);
});

test('records every missing choice at timeout', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  assert.equal(match.revealed.length, 4);
});

test('prepares bot selections during post-reveal cleanup', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  assert.equal(match.game.players.some((player) => player.selected), true);
  advanceReveal(match, match.revealStart + match.game.events.length * 700);
  assert.equal(match.game.phase, 'select');
  assert.equal(match.game.players[0].selected, null);
  assert.equal(match.game.players.slice(1).every((player) => player.selected), true);
});

test('shows one resolved card event at a time', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  const first = match.activeEvent;
  assert.ok(first);
  advanceReveal(match, match.revealStart + 700);
  assert.notEqual(match.activeEvent, first);
});

test('keeps the first event when playback time predates the round start', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  const first = match.activeEvent;
  advanceReveal(match, match.revealStart - 1);
  assert.equal(match.activeEvent, first);
  assert.equal(match.revealFinished, false);
});

test('ends the reveal after the final card action', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  advanceReveal(match, match.revealStart + match.game.events.length * 700);
  assert.equal(match.activeEvent, null);
  assert.equal(match.revealFinished, true);
});

test('finishes playback when a round starts with one survivor', () => {
  const match = startLocalMatch(4);
  for (const player of match.game.players.slice(1)) {
    player.life = 0;
    player.alive = false;
  }
  lockRound(match);
  assert.equal(match.game.phase, 'finished');
  assert.equal(match.activeEvent, null);
  assert.equal(match.revealFinished, true);
});

test('starts the next round without a solo timer after effects finish', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  const finishAt = match.revealStart + match.game.events.length * 700;
  advanceReveal(match, finishAt);
  assert.equal(match.deadline, null);
  assert.equal(match.game.players.slice(1).every((player) => player.selected), true);
});

test('continues with bot-only rounds after the human player is defeated', () => {
  const match = startLocalMatch(4);
  match.game.players[0].life = 0;
  lockRound(match);
  const revealEnd = match.revealStart + match.game.events.length * 700;
  advanceReveal(match, revealEnd);
  assert.equal(match.game.players[0].alive, false);
  assert.equal(match.game.phase, 'select');
  lockRound(match);
  assert.equal(match.game.phase, 'resolve');
  assert.equal(match.game.players.slice(1).every((player) => player.selected), true);
});

test('waits two seconds before locking a bot-only round', () => {
  const match = startLocalMatch(4);
  match.game.players[0].life = 0;
  lockRound(match);
  const revealEnd = match.revealStart + match.game.events.length * 700;

  advanceReveal(match, revealEnd);

  assert.equal(match.game.players[0].alive, false);
  assert.equal(match.game.phase, 'select');
  assert.equal(match.botRoundDeadline, revealEnd + 2000);
});

test('decrements tags and removes expired tags before a new round', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  match.game.players[0].tags = [{ name: 'Custom', rounds: 2 }, { name: 'Other', rounds: 1 }];
  advanceReveal(match, match.revealStart + match.game.events.length * 700);
  assert.deepEqual(match.game.players[0].tags, [{ name: 'Custom', rounds: 1 }]);
});

test('waits for event playback before cleanup and draws one card per survivor', () => {
  const match = startLocalMatch(4);
  match.game.players.forEach((player) => { player.hand = [player.hand[0]]; });
  match.game.players.forEach((player) => { player.selected = null; });
  match.game.players.forEach((player) => { player.life = 100; });
  const deckBefore = match.game.deck.length;
  lockRound(match);
  assert.equal(match.game.deck.length, deckBefore);
  match.game.players[0].tags = [{ name: 'Focused', rounds: 1 }];
  advanceReveal(match, match.revealStart + match.game.events.length * 700);
  assert.deepEqual(match.game.players[0].tags, []);
  assert.equal(match.game.deck.length, deckBefore - 4);
  assert.deepEqual(match.game.players.map((player) => player.hand.length), [1, 1, 1, 1]);
});

test('resolves the local round when the player selects a card', () => {
  const match = startLocalMatch(4);
  const card = match.game.players[0].hand[0];
  assert.equal(selectLocalCard(match, card.id), true);
  assert.equal(match.game.phase, 'resolve');
  assert.equal(match.game.events.some((event) => event.ownerId === 0), true);
});
