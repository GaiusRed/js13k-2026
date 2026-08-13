import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceReveal, lockRound, selectLocalCard, startLocalMatch } from '../src/match.js';

test('records every missing choice at timeout', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  assert.equal(match.revealed.length, 4);
});

test('clears card selections before the next local round', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  assert.equal(match.game.phase, 'select');
  assert.equal(match.game.players.every((player) => player.selected === null), true);
});

test('shows one resolved card event at a time', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  const first = match.activeEvent;
  assert.ok(first);
  advanceReveal(match, match.revealStart + 700);
  assert.notEqual(match.activeEvent, first);
});

test('ends the reveal after the final card action', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  advanceReveal(match, match.revealStart + 5000);
  assert.equal(match.activeEvent, null);
  assert.equal(match.revealFinished, true);
});

test('starts the next round timer after effects finish', () => {
  const match = startLocalMatch(4);
  lockRound(match);
  const finishAt = match.revealStart + 5000;
  advanceReveal(match, finishAt);
  assert.equal(match.deadline, finishAt + 5000);
});

test('decrements tags and removes expired tags before a new round', () => {
  const match = startLocalMatch(4);
  match.game.players[0].tags = [{ name: 'Weaken', rounds: 2 }, { name: 'Other', rounds: 1 }];
  lockRound(match);
  advanceReveal(match, match.revealStart + 5000);
  assert.deepEqual(match.game.players[0].tags, [{ name: 'Weaken', rounds: 1 }]);
});

test('keeps a player selection until the local round resolves', () => {
  const match = startLocalMatch(4);
  const card = match.game.players[0].hand[0];
  assert.equal(selectLocalCard(match, card.id), true);
  assert.equal(match.game.players[0].selected.id, card.id);
  lockRound(match);
  assert.equal(match.game.events.some((event) => event.ownerId === 0), true);
});
