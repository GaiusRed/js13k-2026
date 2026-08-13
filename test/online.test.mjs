import assert from 'node:assert/strict';
import test from 'node:test';
import { startOnlineSession } from '../src/online.js';

function fakeSocket() {
  return { sent: [], send(message) { this.sent.push(message); } };
}

test('the first queued browser client becomes the temporary host', async () => {
  const socket = fakeSocket();
  const states = [];
  await startOnlineSession({ relayUrl: 'wss://relay', clientId: 'host', onState: (state) => states.push(state), socketFactory: async () => socket });
  ['host', 'one', 'two', 'three'].forEach((clientId) => socket.onmessage({ data: `q,${clientId}` }));
  assert.deepEqual(socket.sent.slice(0, 5), ['q,host', 'j,host,0,host', 'j,host,1,one', 'j,host,2,two', 'j,host,3,three']);
  assert.equal(states.length, 1);
  assert.equal(states[0].players.length, 4);
});

test('the online session reports the local player seat', async () => {
  const socket = fakeSocket();
  let seat = null;
  await startOnlineSession({ relayUrl: 'wss://relay', clientId: 'two', onState() {}, onSeat: (value) => { seat = value; }, socketFactory: async () => socket });
  socket.onmessage({ data: 'j,host,2,two' });
  assert.equal(seat, 2);
});

test('the online session reports relay disconnection', async () => {
  const socket = fakeSocket();
  let disconnected = false;
  await startOnlineSession({ relayUrl: 'wss://relay', clientId: 'two', onState() {}, onClose: () => { disconnected = true; }, socketFactory: async () => socket });
  socket.onclose();
  assert.equal(disconnected, true);
});

test('the online session reports match winners', async () => {
  const socket = fakeSocket();
  let winners = null;
  await startOnlineSession({ relayUrl: 'wss://relay', clientId: 'two', onState() {}, onEnd: (value) => { winners = value; }, socketFactory: async () => socket });
  socket.onmessage({ data: 'x,1.3' });
  assert.deepEqual(winners, [1, 3]);
});

test('the online session reports relay errors', async () => {
  const socket = fakeSocket();
  let error = null;
  await startOnlineSession({ relayUrl: 'wss://relay', clientId: 'two', onState() {}, onError: (message) => { error = message; }, socketFactory: async () => socket });
  socket.onmessage({ data: 'invalid' });
  assert.equal(error, 'Invalid relay message');
});
