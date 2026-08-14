import assert from 'node:assert/strict';
import test from 'node:test';
import { botRoundReady, formatMatchResult, onlineSettings, resizeCanvas } from '../src/main.js';

test('sizes the canvas from its displayed dimensions', () => {
  const canvas = { clientWidth: 480, clientHeight: 320, width: 0, height: 0 };
  resizeCanvas(canvas, 2);
  assert.deepEqual(canvas, { clientWidth: 480, clientHeight: 320, width: 960, height: 640 });
});

test('reads the online relay configuration from the URL', () => {
  assert.deepEqual(onlineSettings('?relay=wss%3A%2F%2Frelay.example'), { relayUrl: 'wss://relay.example' });
  assert.equal(onlineSettings(''), null);
});

test('identifies an expired local bot-round delay', () => {
  const match = { isOnline: false, botRoundDeadline: 5000 };
  assert.equal(botRoundReady(match, 4999), false);
  assert.equal(botRoundReady(match, 5000), true);
  assert.equal(botRoundReady({ ...match, isOnline: true }, 5000), false);
});

test('formats the victor and final life totals for a result dialog', () => {
  const game = { winners: [2], players: [{ life: 0 }, { life: 3 }, { life: 6 }, { life: 1 }] };
  assert.deepEqual(formatMatchResult(game), {
    heading: 'DEFEAT',
    summary: 'WINNER\nPLAYER 3\n\nFINAL LIFE\nP1: 0 · P2: 3 · P3: 6 · P4: 1'
  });
});
