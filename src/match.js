import { chooseRandomCard } from './bots.js';
import { debugEvent, gameState } from './debug.js';
import { createGame, drawOnePerSurvivor, finishIfNoCards, resolveRound, selectCard, tickTags } from './engine.js';
import { createRandom } from './random.js';

const revealMs = 700;
const botRoundDelayMs = 2000;

function syncPlayback(match) {
  match.game.activeEvent = match.activeEvent;
  match.game.revealStart = match.revealStart;
  match.game.revealFinished = match.revealFinished;
}

export function startLocalMatch(seed = Date.now()) {
  const game = createGame(seed, ['human', 'bot', 'bot', 'bot']);
  const match = {
    game,
    random: createRandom(seed ^ 0x9e3779b9),
    deadline: null,
    botRoundDeadline: null,
    round: 1
  };
  prepareLocalRound(match);
  return match;
}

export function selectLocalCard(match, cardId) {
  if (match.activeEvent) return false;
  const selected = selectCard(match.game, 0, cardId);
  if (selected && allLivingPlayersReady(match.game)) lockRound(match);
  return selected;
}

export function allLivingPlayersReady(game) {
  return game.players.every((player) => !player.alive || player.selected);
}

export function prepareLocalRound(match) {
  for (const player of match.game.players) {
    if (player.kind !== 'bot' || !player.alive || player.selected) continue;
    const cardId = chooseRandomCard(match.game, player.id, match.random);
    selectCard(match.game, player.id, cardId);
  }
}

function discardSelections(match) {
  const before = DEBUG ? gameState(match.game) : null;
  for (const player of match.game.players) {
    if (!player.selected) continue;
    player.hand = player.hand.filter((card) => card.id !== player.selected.id);
    match.game.discard.push(player.selected);
    player.selected = null;
  }
  if (DEBUG) debugEvent('PLAYED CARDS DISCARDED', { before, after: gameState(match.game) });
}

function cleanupRound(match, now) {
  const { game } = match;
  if (DEBUG) debugEvent('CLEANUP START', { round: match.round, now, state: gameState(game) });
  discardSelections(match);
  tickTags(game);
  drawOnePerSurvivor(game);
  if (finishIfNoCards(game)) return;
  match.round += 1;
  game.phase = 'select';
  if (match.roundMs) match.deadline = now + match.roundMs;
  else {
    prepareLocalRound(match);
    match.deadline = null;
    if (!game.players[0].alive) {
      match.botRoundDeadline = now + botRoundDelayMs;
      syncPlayback(match);
      return;
    }
  }
  syncPlayback(match);
  if (DEBUG) debugEvent('NEXT ROUND READY', { round: match.round, deadline: match.deadline, state: gameState(game) });
}

export function advanceReveal(match, now = Date.now()) {
  const wasRevealing = !match.revealFinished;
  const index = Math.max(0, Math.floor((now - match.revealStart) / revealMs));
  match.activeEvent = match.game.events[index] ?? null;
  match.revealFinished = index >= match.game.events.length;
  syncPlayback(match);
  if (match.revealFinished && wasRevealing) {
    if (DEBUG) debugEvent('EVENT PLAYBACK COMPLETE', { round: match.round, eventCount: match.game.events.length, state: gameState(match.game) });
    if (match.game.phase !== 'finished') cleanupRound(match, now);
    else discardSelections(match);
  }
  return match.activeEvent;
}

export function lockRound(match) {
  const { game, random } = match;
  if (DEBUG) debugEvent('ROUND LOCKED', { round: match.round, deadline: match.deadline, state: gameState(game) });
  for (const player of game.players) {
    if (player.alive && !player.selected) {
      const cardId = chooseRandomCard(game, player.id, random);
      selectCard(game, player.id, cardId);
      if (DEBUG) debugEvent('AUTOMATIC SELECTION', { playerId: player.id, cardId, state: gameState(game) });
    }
  }
  resolveRound(game, Math.floor(random() * 0xffffffff));
  match.revealStart = Date.now();
  match.activeEvent = game.events[0] ?? null;
  match.revealFinished = !match.activeEvent;
  syncPlayback(match);
  match.revealed = game.players
    .filter((player) => player.selected)
    .map((player) => ({ ownerId: player.id, card: player.selected }));
  if (game.phase === 'finished') return game;
  match.deadline = null;
  return game;
}
