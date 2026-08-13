import { createDeck } from './cards.js';
import { createRandom, shuffle } from './random.js';

export function drawToFour(game) {
  for (const player of game.players) {
    while (player.alive && player.hand.length < 4 && game.deck.length) {
      player.hand.push(game.deck.pop());
    }
  }
  return game;
}

export function createGame(seed, playerKinds) {
  if (playerKinds.length !== 4) throw new Error('A match needs four players');
  const random = createRandom(seed);
  const game = {
    seed,
    random,
    deck: shuffle(createDeck(), random),
    discard: [],
    players: playerKinds.map((kind, id) => ({
      id,
      kind,
      life: 8,
      hand: [],
      selected: null,
      alive: true
    })),
    phase: 'select',
    winners: [],
    events: []
  };
  return drawToFour(game);
}

export function nextAliveLeft(game, playerId) {
  for (let offset = 1; offset < game.players.length; offset += 1) {
    const player = game.players[(playerId - offset + game.players.length) % game.players.length];
    if (player.alive) return player.id;
  }
  return null;
}

function targetFor(game, playerId, target) {
  if (target === 'left') return nextAliveLeft(game, playerId);
  if (target === 'right') {
    for (let offset = 1; offset < game.players.length; offset += 1) {
      const player = game.players[(playerId + offset) % game.players.length];
      if (player.alive) return player.id;
    }
    return null;
  }
  if (target === 'across') {
    const player = game.players[(playerId + 2) % game.players.length];
    return player.alive ? player.id : nextAliveLeft(game, playerId);
  }
  return playerId;
}

function markDefeated(game) {
  for (const player of game.players) {
    if (player.life <= 0) player.alive = false;
  }
}

function finishWithSurvivor(game) {
  const alive = game.players.filter((player) => player.alive);
  if (alive.length === 1) {
    game.phase = 'finished';
    game.winners = [alive[0].id];
    return true;
  }
  return false;
}

export function selectCard(game, playerId, cardId) {
  const player = game.players[playerId];
  if (game.phase !== 'select' || !player?.alive) return false;
  const card = player.hand.find((item) => item.id === cardId);
  if (!card) return false;
  player.selected = card;
  return true;
}

export function finishIfNoCards(game) {
  if (game.deck.length || game.players.some((player) => player.alive && player.hand.length)) return false;
  const highest = Math.max(...game.players.filter((player) => player.alive).map((player) => player.life));
  game.winners = game.players.filter((player) => player.alive && player.life === highest).map((player) => player.id);
  game.phase = 'finished';
  return true;
}

export function resolveRound(game, tieSeed) {
  markDefeated(game);
  if (finishWithSurvivor(game)) return game.events;
  const random = createRandom(tieSeed);
  const selected = game.players
    .filter((player) => player.selected)
    .map((player) => ({ ownerId: player.id, card: player.selected }));
  const speeds = [...new Set(selected.map((item) => item.card.speed))].sort((a, b) => b - a);
  const order = speeds.flatMap((speed) => shuffle(selected.filter((item) => item.card.speed === speed), random));
  game.events = [];
  game.phase = 'resolve';

  for (const item of order) {
    const targetId = targetFor(game, item.ownerId, item.card.target);
    game.events.push({ ownerId: item.ownerId, cardId: item.card.id, targetId });
    if (typeof item.card.effect === 'function') item.card.effect(game, item.ownerId, targetId);
    markDefeated(game);
    if (finishWithSurvivor(game)) break;
  }
  return game.events;
}
