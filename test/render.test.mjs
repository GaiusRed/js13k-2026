import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderer } from '../src/render.js';

function context() {
  const labels = [];
  return {
    labels,
    setTransform() {}, fillRect() {}, strokeRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {},
    fillText(text) { labels.push(text); }
  };
}

test('labels the Target Wheel relationships', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ game: { players: [{ life: 8, hand: [] }, { life: 8, hand: [] }, { life: 8, hand: [] }, { life: 8, hand: [] }] }, deadline: Date.now() + 5000 });
  assert.deepEqual(['LEFT', 'ACROSS', 'RIGHT', 'YOU'].every((label) => drawing.labels.includes(label)), true);
});

test('draws a target line for revealed card events', () => {
  const drawing = context();
  let lines = 0;
  drawing.lineTo = () => { lines += 1; };
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [{ ownerId: 0, targetId: 1 }] }, deadline: Date.now() + 5000 });
  assert.equal(lines, 1);
});

test('shows the assigned online player hand', () => {
  const drawing = context();
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [] }));
  players[1].hand = [{ name: 'Online Card' }];
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ localPlayerId: 1, game: { players, events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('Online Card'), true);
});

test('labels the active source and target players', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ activeEvent: { ownerId: 0, targetIds: [1], cardId: 3 }, game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('ACTING'), true);
  assert.equal(drawing.labels.includes('TARGET'), true);
});

test('shows the current card effect text', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ activeEvent: { ownerId: 0, targetIds: [1], cardName: 'Red', effectText: 'DEAL 1' }, game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('Red: DEAL 1'), true);
});

test('highlights the selected local card', () => {
  let outlines = 0;
  const drawing = context();
  drawing.strokeRect = () => { outlines += 1; };
  const card = { id: 9, name: 'Red' };
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [] }));
  players[0] = { life: 8, hand: [card], selected: card };
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ game: { players, events: [] }, deadline: Date.now() + 5000 });
  assert.equal(outlines, 1);
});

test('shows the current matchmaking or result status', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ status: 'Waiting for players', game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('Waiting for players'), true);
});

test('scales drawing to the displayed canvas size', () => {
  const drawing = context();
  const transforms = [];
  drawing.setTransform = (...values) => transforms.push(values);
  const canvas = { clientWidth: 800, clientHeight: 600, width: 1600, height: 1200, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.deepEqual(transforms, [[2, 0, 0, 2, 0, 0]]);
});

test('shows player tags with their remaining rounds', () => {
  const drawing = context();
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [], tags: [] }));
  players[3].tags = [{ name: 'Weaken', rounds: 2 }];
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ game: { players, events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('Weaken 2'), true);
});

test('reports the clicked local card index', () => {
  const drawing = context();
  let click;
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener(type, listener) { if (type === 'click') click = listener; } };
  const renderer = createRenderer(canvas);
  let selected = null;
  renderer.onCardSelect((index) => { selected = index; });
  click({ offsetX: 240, offsetY: 560 });
  assert.equal(selected, 0);
});
