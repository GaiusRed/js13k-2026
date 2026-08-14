import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderer } from '../src/render.js';

function context() {
  const labels = [];
  const entries = [];
  return {
    labels,
    entries,
    setTransform() {}, fillRect() {}, strokeRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {},
    fillText(text, x, y) { labels.push(text); entries.push({ text, x, y }); }
  };
}

test('shows a prompt instead of a countdown for solo selection', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ isOnline: false, game: { players: Array.from({ length: 4 }, () => ({ alive: true, life: 8, hand: [] })), events: [] }, deadline: null });
  assert.equal(drawing.labels.includes('CHOOSE A CARD'), true);
});

test('shows online readiness and a countdown', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ isOnline: true, game: { players: [{ alive: true, selected: {}, life: 8, hand: [] }, { alive: true, selected: null, life: 8, hand: [] }, { alive: false, selected: null, life: 0, hand: [] }, { alive: true, selected: {}, life: 8, hand: [] }], events: [] }, deadline: Date.now() + 30000 });
  assert.equal(drawing.labels.some((label) => label.startsWith('READY 2/3')), true);
});

test('labels the Target Wheel without an across target', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ game: { deck: [{ id: 1 }], players: [{ life: 8, hand: [] }, { life: 8, hand: [] }, { life: 8, hand: [] }, { life: 8, hand: [] }] }, deadline: Date.now() + 5000 });
  assert.deepEqual(['LEFT', 'OPPONENT', 'RIGHT', 'YOU', 'DECK 1'].every((label) => drawing.labels.includes(label)), true);
  assert.equal(drawing.labels.includes('ACROSS'), false);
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

test('uses the local-player color for an online player in any seat', () => {
  const drawing = context();
  const boxes = [];
  drawing.fillRect = (x, y) => boxes.push({ x, y, color: drawing.fillStyle });
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ localPlayerId: 2, game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.equal(boxes.some((box) => box.x === 335 && box.y === 455 && box.color === '#31543d'), true);
});

test('labels the active source and target players', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ activeEvent: { ownerId: 0, targetIds: [1], cardId: 3 }, game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('ACTING'), true);
  assert.equal(drawing.labels.includes('TARGET'), true);
});

test('shows active-event player snapshots during playback', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [], tags: [] }));
  createRenderer(canvas).draw({ activeEvent: { ownerId: 0, targetIds: [1], state: [[3, [['Marked', 2]]], [8, []], [8, []], [8, []]] }, game: { players, events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('♥ 3 · 0 cards'), true);
  assert.equal(drawing.labels.includes('Marked 2'), true);
});

test('does not overlap acting and target labels for a self-targeted event', () => {
  const drawing = context();
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ activeEvent: { ownerId: 0, targetIds: [0], cardId: 3 }, game: { players: Array.from({ length: 4 }, () => ({ life: 8, hand: [] })), events: [] }, deadline: Date.now() + 5000 });
  assert.equal(drawing.labels.includes('ACTING'), true);
  assert.equal(drawing.labels.includes('TARGET'), false);
});

test('draws action labels away from player tags', () => {
  const drawing = context();
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [], tags: [] }));
  players[0].tags = [{ name: 'Infused', rounds: 2 }];
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener() {} };
  createRenderer(canvas).draw({ activeEvent: { ownerId: 0, targetIds: [1], cardId: 3 }, game: { players, events: [] }, deadline: Date.now() + 5000 });
  const acting = drawing.entries.find((entry) => entry.text === 'ACTING');
  const tag = drawing.entries.find((entry) => entry.text === 'Infused 2');
  assert.ok(Math.abs(acting.y - tag.y) >= 20);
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
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [] }));
  players[0].hand = Array.from({ length: 4 }, (_, id) => ({ id, name: 'Card' }));
  renderer.draw({ game: { players, events: [] } });
  let selected = null;
  renderer.onCardSelect((index) => { selected = index; });
  click({ offsetX: 240, offsetY: 560 });
  assert.equal(selected, 0);
});

test('reports the first card when its left half is clicked', () => {
  const drawing = context();
  let click;
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener(type, listener) { if (type === 'click') click = listener; } };
  const renderer = createRenderer(canvas);
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [] }));
  players[0].hand = Array.from({ length: 4 }, (_, id) => ({ id, name: 'Card' }));
  renderer.draw({ game: { players, events: [] } });
  let selected = null;
  renderer.onCardSelect((index) => { selected = index; });
  click({ offsetX: 220, offsetY: 560 });
  assert.equal(selected, 0);
});

test('reports the second card when its left half is clicked', () => {
  const drawing = context();
  let click;
  const canvas = { clientWidth: 800, clientHeight: 600, width: 800, height: 600, getContext: () => drawing, addEventListener(type, listener) { if (type === 'click') click = listener; } };
  const renderer = createRenderer(canvas);
  const players = Array.from({ length: 4 }, () => ({ life: 8, hand: [] }));
  players[0].hand = Array.from({ length: 4 }, (_, id) => ({ id, name: 'Card' }));
  renderer.draw({ game: { players, events: [] } });
  let selected = null;
  renderer.onCardSelect((index) => { selected = index; });
  click({ offsetX: 300, offsetY: 560 });
  assert.equal(selected, 1);
});
