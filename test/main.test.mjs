import assert from 'node:assert/strict';
import test from 'node:test';
import { onlineSettings, resizeCanvas } from '../src/main.js';

test('sizes the canvas from its displayed dimensions', () => {
  const canvas = { clientWidth: 480, clientHeight: 320, width: 0, height: 0 };
  resizeCanvas(canvas, 2);
  assert.deepEqual(canvas, { clientWidth: 480, clientHeight: 320, width: 960, height: 640 });
});

test('reads the online relay configuration from the URL', () => {
  assert.deepEqual(onlineSettings('?relay=wss%3A%2F%2Frelay.example'), { relayUrl: 'wss://relay.example' });
  assert.equal(onlineSettings(''), null);
});
