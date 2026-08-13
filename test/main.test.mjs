import assert from 'node:assert/strict';
import test from 'node:test';
import { resizeCanvas } from '../src/main.js';

test('sizes the canvas from its displayed dimensions', () => {
  const canvas = { clientWidth: 480, clientHeight: 320, width: 0, height: 0 };
  resizeCanvas(canvas, 2);
  assert.deepEqual(canvas, { clientWidth: 480, clientHeight: 320, width: 960, height: 640 });
});
