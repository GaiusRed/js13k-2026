import assert from 'node:assert/strict';
import test from 'node:test';
import { connectOnline, createHost, createMatchmaking, decodeMessage, encodeChoice, encodeState } from '../src/network.js';

function fakeSocket() {
  return { send(message) { this.sent = message; } };
}

test('encodes and decodes a compact player card choice', () => {
  assert.equal(encodeChoice(2, 17), 'c,2,17');
  assert.deepEqual(decodeMessage('c,2,17'), { type: 'choice', playerId: 2, cardId: 17 });
});

test('the temporary host assigns the first four queued players', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message));
  ['host', 'one', 'two', 'three', 'four'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  assert.deepEqual(messages.slice(0, 4), ['j,host,0,host', 'j,host,1,one', 'j,host,2,two', 'j,host,3,three']);
});

test('the host broadcasts state after four seats are filled', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message));
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.publish({ phase: 'select', players: [{ life: 8 }] });
  assert.deepEqual(decodeMessage(messages.at(-1)), { type: 'state', state: { phase: 'select', players: [{ life: 8 }] } });
});

test('the host starts a four-human game when matchmaking fills', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  const state = decodeMessage(messages.at(-1)).state;
  assert.equal(state.players.length, 4);
  assert.deepEqual(state.players.map((player) => player.kind), ['human', 'human', 'human', 'human']);
});

test('the host applies a player card choice and publishes state', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  const cardId = host.game().players[1].hand[0].id;
  host.receive({ type: 'choice', playerId: 1, cardId });
  assert.equal(decodeMessage(messages.at(-1)).state.players[1].selected.id, cardId);
});

test('the host locks an online round at the deadline', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  assert.equal(host.tick(Infinity), true);
  assert.equal(decodeMessage(messages.at(-1)).state.phase, 'resolve');
  assert.equal(host.game().players.some((player) => player.selected), true);
});

test('the host gives online players 30 seconds to choose', () => {
  const host = createHost('host', () => {}, 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  assert.equal(host.tick(Date.now() + 29000), false);
  assert.equal(host.tick(Infinity), true);
});

test('the host resolves immediately when every living player is ready', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.game().players.forEach((player) => host.receive({
    type: 'choice', playerId: player.id, cardId: player.hand[0].id
  }));
  assert.equal(decodeMessage(messages.at(-1)).state.phase, 'resolve');
});

test('the host broadcasts each active resolution event', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.tick(Infinity);
  assert.equal(host.tick(Date.now() + 800), true);
  const state = decodeMessage(messages.at(-1)).state;
  assert.ok(state.activeEvent);
  assert.equal(state.revealFinished, false);
});

test('the host broadcasts cleanup after the final resolution event', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.game().players.forEach((player) => { player.life = 100; });
  host.tick(Infinity);
  assert.equal(host.tick(Infinity), true);
  const state = decodeMessage(messages.at(-1)).state;
  assert.equal(state.phase, 'select');
  assert.equal(state.players.every((player) => player.selected === null), true);
});

test('the host sends an end message after a winning online round', () => {
  const messages = [];
  const host = createHost('host', (message) => messages.push(message), 7);
  ['host', 'one', 'two', 'three'].forEach((clientId) => host.receive({ type: 'queue', clientId }));
  host.game().players.slice(1).forEach((player) => { player.life = 0; });
  host.tick(Infinity);
  assert.deepEqual(decodeMessage(messages.at(-1)), { type: 'end', winners: [0] });
});

test('sends a queue message when online matchmaking starts', async () => {
  const socket = fakeSocket();
  const matchmaking = await createMatchmaking({ socketFactory: async () => socket });
  matchmaking.join('rainbow-player');
  assert.equal(socket.sent, 'q,rainbow-player');
});

test('reports seats and round choices from relay messages', async () => {
  const socket = fakeSocket();
  const matchmaking = await createMatchmaking({ socketFactory: async () => socket });
  const received = [];
  matchmaking.onMessage((message) => received.push(message));
  socket.onmessage({ data: 'j,host,2,rainbow-player' });
  matchmaking.choose(2, 7);
  assert.deepEqual(received, [{ type: 'join', hostId: 'host', playerId: 2, clientId: 'rainbow-player' }]);
  assert.equal(socket.sent, 'c,2,7');
});

test('reports a relay disconnect', async () => {
  const socket = fakeSocket();
  const matchmaking = await createMatchmaking({ socketFactory: async () => socket });
  let disconnected = false;
  matchmaking.onClose(() => { disconnected = true; });
  socket.onclose();
  assert.equal(disconnected, true);
});

test('connectOnline sends a queue request and applies host state', async () => {
  const socket = fakeSocket();
  const states = [];
  const connection = await connectOnline('wss://relay', 'rainbow-player', (state) => states.push(state), {
    socketFactory: async () => socket
  });
  socket.onmessage({ data: encodeState({ phase: 'select' }) });
  assert.equal(socket.sent, 'q,rainbow-player');
  assert.deepEqual(states, [{ phase: 'select' }]);
  connection.close();
});
