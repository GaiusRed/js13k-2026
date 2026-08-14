const partySocketUrl = 'https://play.js13kgames.com/2026/online/partysocket.js';
import { createGame, selectCard } from './engine.js';
import { advanceReveal, allLivingPlayersReady, lockRound } from './match.js';
import { createRandom } from './random.js';

export const onlineRoundMs = 30000;

export function encodeChoice(playerId, cardId) {
  return `c,${playerId},${cardId}`;
}

export function encodeState(state) {
  return `s,${encodeURIComponent(JSON.stringify(state))}`;
}

export function decodeMessage(message) {
  const [code, first, second, third] = message.split(',');
  if (code === 'q') return { type: 'queue', clientId: first };
  if (code === 'j') return { type: 'join', hostId: first, playerId: Number(second), clientId: third };
  if (code === 'c') return { type: 'choice', playerId: Number(first), cardId: Number(second) };
  if (code === 's') {
    try {
      return { type: 'state', state: JSON.parse(decodeURIComponent(first)) };
    } catch {
      return { type: 'error', message: 'Invalid relay message' };
    }
  }
  if (code === 'x') return { type: 'end', winners: first ? first.split('.').map(Number) : [] };
  return { type: 'error', message: 'Invalid relay message' };
}

export function createHost(hostId, send, seed = Date.now()) {
  const players = [];
  let game = null;
  let match = null;
  const publishRoundState = () => send(game.phase === 'finished' ? `x,${game.winners.join('.')}` : encodeState(game));
  return {
    receive(message) {
      if (message.type === 'choice' && game && selectCard(game, message.playerId, message.cardId)) {
        if (allLivingPlayersReady(game)) lockRound(match);
        publishRoundState();
        return;
      }
      if (message.type !== 'queue' || players.length === 4 || players.includes(message.clientId)) return;
      const playerId = players.length;
      players.push(message.clientId);
      send(`j,${hostId},${playerId},${message.clientId}`);
      if (players.length === 4) {
        game = createGame(seed, ['human', 'human', 'human', 'human']);
        match = { game, random: createRandom(seed ^ 0x9e3779b9), deadline: Date.now() + onlineRoundMs, round: 1, roundMs: onlineRoundMs };
        send(encodeState(game));
      }
    },
    ready() { return players.length === 4; },
    players() { return [...players]; },
    game() { return game; },
    tick(now = Date.now()) {
      if (match?.activeEvent) {
        const previousEvent = match.activeEvent;
        advanceReveal(match, now);
        if (match.revealFinished) {
          send(game.phase === 'finished' ? `x,${game.winners.join('.')}` : encodeState(game));
          return true;
        }
        if (match.activeEvent !== previousEvent) {
          send(encodeState(game));
          return true;
        }
        return false;
      }
      if (!match || now < match.deadline || game.phase !== 'select') return false;
      lockRound(match);
      publishRoundState();
      return true;
    },
    publish(state) {
      if (players.length === 4) send(encodeState(state));
    }
  };
}

async function openPartySocket(url) {
  const module = await import(/* @vite-ignore */ partySocketUrl);
  const PartySocket = module.PartySocket || module.default;
  return new PartySocket({ host: url });
}

export async function createMatchmaking({ url, socketFactory = openPartySocket } = {}) {
  const socket = await socketFactory(url);
  let listener = () => {};
  let closeListener = () => {};
  socket.onmessage = (event) => {
    listener(decodeMessage(event.data));
  };
  socket.onclose = () => closeListener();

  const send = (message) => socket.send(message);
  return {
    join(clientId) { send(`q,${clientId}`); },
    choose(playerId, cardId) { send(encodeChoice(playerId, cardId)); },
    send,
    onMessage(callback) { listener = callback; },
    onClose(callback) { closeListener = callback; },
    close() { socket.close?.(); }
  };
}

export async function connectOnline(relayUrl, clientId, onState, options = {}) {
  const matchmaking = await createMatchmaking({ url: relayUrl, ...options });
  matchmaking.onMessage((message) => {
    if (message.type === 'state') onState(message.state);
  });
  matchmaking.join(clientId);
  return matchmaking;
}
