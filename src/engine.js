import { createDeck } from './cards.js';
import { debugEvent, gameState, playerState } from './debug.js';
import { createRandom, shuffle } from './random.js';

export function drawToFour(game) {
  const before = DEBUG ? gameState(game) : null;
  for (const player of game.players) {
    while (player.alive && player.hand.length < 4 && game.deck.length) {
      player.hand.push(game.deck.pop());
    }
  }
  if (DEBUG) debugEvent('INITIAL DRAW', { before, after: gameState(game) });
  return game;
}

export function drawOnePerSurvivor(game) {
  const before = DEBUG ? gameState(game) : null;
  for (const player of game.players) {
    if (player.alive && game.deck.length) player.hand.push(game.deck.pop());
  }
  if (DEBUG) debugEvent('CLEANUP DRAW', { before, after: gameState(game) });
  return game;
}

export function tickTags(game) {
  const before = DEBUG ? gameState(game) : null;
  for (const player of game.players) {
    if (!player.alive) continue;
    player.tags = player.tags
      .map((tag) => ({ ...tag, rounds: tag.rounds - 1 }))
      .filter((tag) => tag.rounds > 0);
  }
  if (DEBUG) debugEvent('TAG DECAY', { before, after: gameState(game) });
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
      alive: true,
      tags: []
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
  if (target === 'left') return [nextAliveLeft(game, playerId)].filter((id) => id !== null);
  if (target === 'right') {
    for (let offset = 1; offset < game.players.length; offset += 1) {
      const player = game.players[(playerId + offset) % game.players.length];
      if (player.alive) return [player.id];
    }
    return [];
  }
  if (target === 'all') return game.players.filter((player) => player.alive).map((player) => player.id);
  return [playerId];
}

function effectText(effect) {
  if (effect.type === 'heal') return `HEAL ${effect.amount}`;
  if (effect.type === 'setTag') return `${effect.tag.toUpperCase()} ${effect.rounds}`;
  if (effect.type === 'removeTag') return `REMOVE ${effect.tag.toUpperCase()}`;
  if (effect.type === 'removeAllTags') return 'REMOVE ALL TAGS';
  if (effect.type === 'damageTagDuration') return 'DEAL TAG DURATION';
  if (effect.type === 'ifTag') return `IF ${effect.tag.toUpperCase()}`;
  if (effect.type === 'ifOwnerTag') return `IF ${effect.tag.toUpperCase()}`;
  return `DEAL ${effect.amount}`;
}

export function setTag(player, tag, rounds) {
  const existing = player.tags.find((item) => item.name === tag);
  if (existing) existing.rounds = rounds;
  else player.tags.push({ name: tag, rounds });
}

export function removeTag(player, tag) {
  player.tags = player.tags.filter((item) => item.name !== tag);
}

export const EFFECT_HANDLERS = {
  damage(game, action, ownerId, targetId) {
    game.players[targetId].life -= action.amount;
  },
  heal(game, action, ownerId, targetId) {
    game.players[targetId].life += action.amount;
  },
  setTag(game, action, ownerId, targetId) {
    setTag(game.players[targetId], action.tag, action.rounds);
  },
  removeTag(game, action, ownerId, targetId) {
    removeTag(game.players[targetId], action.tag);
  },
  removeAllTags(game, action, ownerId, targetId) {
    game.players[targetId].tags = [];
  },
  damageTagDuration(game, action, ownerId, targetId) {
    game.players[targetId].life -= game.players[targetId].tags.reduce((total, tag) => total + tag.rounds, 0);
  },
  ifTag(game, action, ownerId, targetId) {
    const hasTag = game.players[targetId].tags.some((tag) => tag.name === action.tag);
    if (hasTag === action.present) action.then.forEach((nested) => applyAction(game, nested, ownerId, targetId));
  },
  ifOwnerTag(game, action, ownerId, targetId) {
    const hasTag = game.players[ownerId].tags.some((tag) => tag.name === action.tag);
    if (hasTag === action.present) action.then.forEach((nested) => applyAction(game, nested, ownerId, targetId));
  },
  sequence(game, action, ownerId, targetId) {
    action.then.forEach((nested) => applyAction(game, nested, ownerId, targetId));
  }
};

export function applyAction(game, action, ownerId, targetId) {
  const handler = EFFECT_HANDLERS[action.type];
  if (!handler) throw new Error(`Unknown effect: ${action.type}`);
  handler(game, action, ownerId, targetId);
}

function markDefeated(game) {
  for (const player of game.players) {
    if (player.life <= 0) {
      player.life = 0;
      player.alive = false;
    }
  }
}

function finishWithSurvivor(game) {
  const alive = game.players.filter((player) => player.alive);
  if (alive.length < 2) {
    game.phase = 'finished';
    game.winners = alive.map((player) => player.id);
    if (DEBUG) debugEvent('LAST SURVIVOR', gameState(game));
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
  if (DEBUG) debugEvent('CARD SELECTED', { player: playerState(player), card, state: gameState(game) });
  return true;
}

export function finishIfNoCards(game) {
  if (game.deck.length || game.players.some((player) => player.alive && player.hand.length)) return false;
  const highest = Math.max(...game.players.filter((player) => player.alive).map((player) => player.life));
  game.winners = game.players.filter((player) => player.alive && player.life === highest).map((player) => player.id);
  game.phase = 'finished';
  if (DEBUG) debugEvent('DECK-OUT WINNERS', gameState(game));
  return true;
}

export function resolveRound(game, tieSeed) {
  if (DEBUG) debugEvent('ROUND START', { tieSeed, state: gameState(game) });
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
  if (DEBUG) debugEvent('RESOLUTION ORDER', {
    tieSeed,
    order: order.map(({ ownerId, card }) => ({ ownerId, card: card.name, speed: card.speed })),
    state: gameState(game)
  });

  for (const item of order) {
    if (!game.players[item.ownerId].alive) {
      if (DEBUG) debugEvent('CARD SKIPPED', { ownerId: item.ownerId, card: item.card.name, reason: 'owner eliminated', state: gameState(game) });
      continue;
    }
    for (const effect of item.card.effects) {
      const targetIds = targetFor(game, item.ownerId, effect.target);
      const before = DEBUG ? gameState(game) : null;
      game.events.push({
        ownerId: item.ownerId,
        cardId: item.card.id,
        cardName: item.card.name,
        effectText: effectText(effect),
        targetIds
      });
      targetIds.forEach((targetId) => applyAction(game, effect, item.ownerId, targetId));
      markDefeated(game);
      game.events.at(-1).state = game.players.map((player) => [player.life, player.tags.map((tag) => [tag.name, tag.rounds])]);
      if (DEBUG) debugEvent('EFFECT RESOLVED', {
        ownerId: item.ownerId,
        card: item.card.name,
        effect,
        targets: targetIds.map((targetId) => playerState(game.players[targetId])),
        before,
        after: gameState(game)
      });
      if (finishWithSurvivor(game)) return game.events;
      if (!game.players[item.ownerId].alive) {
        if (DEBUG) debugEvent('CARD ABORTED', { ownerId: item.ownerId, card: item.card.name, reason: 'owner eliminated', state: gameState(game) });
        break;
      }
    }
  }
  return game.events;
}
