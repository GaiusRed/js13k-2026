export function chooseRandomCard(game, playerId, random) {
  const hand = game.players[playerId]?.hand ?? [];
  if (!hand.length) return null;
  return hand[Math.floor(random() * hand.length)].id;
}
