import { chooseRandomCard } from './bots.js';
import { createGame, drawToFour, finishIfNoCards, resolveRound, selectCard, tickTags } from './engine.js';
import { createRandom } from './random.js';

const roundMs = 5000;
const revealMs = 700;

export function startLocalMatch(seed = Date.now()) {
  const game = createGame(seed, ['human', 'bot', 'bot', 'bot']);
  return {
    game,
    random: createRandom(seed ^ 0x9e3779b9),
    deadline: Date.now() + roundMs,
    round: 1
  };
}

export function selectLocalCard(match, cardId) {
  if (match.activeEvent) return false;
  return selectCard(match.game, 0, cardId);
}

export function advanceReveal(match, now = Date.now()) {
  const wasRevealing = !match.revealFinished;
  const index = Math.floor((now - match.revealStart) / revealMs);
  match.activeEvent = match.game.events[index] ?? null;
  match.revealFinished = index >= match.game.events.length;
  if (match.revealFinished && wasRevealing) {
    tickTags(match.game);
    match.deadline = now + roundMs;
  }
  return match.activeEvent;
}

export function lockRound(match) {
  const { game, random } = match;
  for (const player of game.players) {
    if (player.alive && !player.selected) {
      selectCard(game, player.id, chooseRandomCard(game, player.id, random));
    }
  }
  resolveRound(game, Math.floor(random() * 0xffffffff));
  match.revealStart = Date.now();
  match.activeEvent = game.events[0] ?? null;
  match.revealFinished = false;
  match.revealed = game.players
    .filter((player) => player.selected)
    .map((player) => ({ ownerId: player.id, card: player.selected }));
  if (game.phase === 'finished') return game;

  for (const player of game.players) {
    if (!player.selected) continue;
    player.hand = player.hand.filter((card) => card.id !== player.selected.id);
    game.discard.push(player.selected);
    player.selected = null;
  }
  drawToFour(game);
  if (finishIfNoCards(game)) return game;
  match.round += 1;
  match.deadline = null;
  game.phase = 'select';
  return game;
}
