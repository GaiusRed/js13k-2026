// REMOVE BEFORE SUBMISSION: development-only gameplay diagnostics.
globalThis.DEBUG ??= true;
let sequence = 0;

export function playerState(player) {
  return {
    id: player.id,
    life: player.life,
    alive: player.alive,
    hand: player.hand.map((card) => card.name),
    selected: player.selected?.name ?? null,
    tags: player.tags.map(({ name, rounds }) => ({ name, rounds }))
  };
}

export function gameState(game) {
  return {
    phase: game.phase,
    deck: game.deck.length,
    discard: game.discard.length,
    winners: [...game.winners],
    players: game.players.map(playerState)
  };
}

export function debugEvent(name, detail) {
  console.log(`[RAINBOW DEBUG] ${JSON.stringify({ sequence: ++sequence, event: name, detail })}`);
}
