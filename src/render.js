export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  let select = () => {};
  let firstCardLeft = 0;

  function selectionLabel(match) {
    if (!match.isOnline) return 'CHOOSE A CARD';
    const living = match.game.players.filter((player) => player.alive).length;
    const ready = match.game.players.filter((player) => player.alive && player.selected).length;
    const seconds = Math.max(0, (match.deadline - Date.now()) / 1000).toFixed(1);
    return `READY ${ready}/${living} · ${seconds}`;
  }

  function draw(match) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = canvas.width / width;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = '#10152a';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#fff';
    context.font = 'bold 16px sans-serif';
    context.textAlign = 'center';
    const localPlayerId = match.localPlayerId ?? 0;
    const seats = [[90, height / 2, 'LEFT', (localPlayerId + 3) % 4], [width / 2, 90, 'OPPONENT', (localPlayerId + 2) % 4], [width - 90, height / 2, 'RIGHT', (localPlayerId + 1) % 4], [width / 2, height - 110, 'YOU', localPlayerId]];
    const positions = Object.fromEntries(seats.map(([x, y, , id]) => [id, [x, y]]));
    const actions = match.revealFinished ? [] : match.activeEvent ? [match.activeEvent] : match.game.events ?? [];
    for (const event of actions) {
      const owner = positions[event.ownerId];
      for (const targetId of event.targetIds ?? [event.targetId]) {
        const target = positions[targetId];
        if (!owner || !target) continue;
        context.beginPath();
        context.moveTo(...owner);
        context.lineTo(...target);
        context.stroke();
      }
    }
    for (const [x, y, label, id] of seats) {
      const player = match.game.players[id];
      const state = match.activeEvent?.state?.[id];
      const life = state?.[0] ?? player.life;
      const tags = state?.[1] ?? player.tags ?? [];
      context.fillStyle = id === localPlayerId ? '#31543d' : '#22294a';
      context.fillRect(x - 65, y - 35, 130, 70);
      context.fillStyle = '#fff';
      context.fillText(label, x, y - 10);
      context.font = '14px sans-serif';
      context.fillText(`♥ ${life} · ${player.hand.length} cards`, x, y + 14);
      context.fillText(tags.map((tag) => `${tag[0] ?? tag.name} ${tag[1] ?? tag.rounds}`).join(' '), x, y + 30);
      if (id !== localPlayerId) {
        context.fillStyle = '#8155a5';
        context.fillRect(x + 46, y - 24, 14, 30);
      }
      context.font = 'bold 16px sans-serif';
    }
    if (match.activeEvent) {
      const owner = positions[match.activeEvent.ownerId];
      if (owner) context.fillText('ACTING', owner[0], owner[1] - 48);
      for (const targetId of match.activeEvent.targetIds ?? [match.activeEvent.targetId]) {
        if (targetId === match.activeEvent.ownerId) continue;
        const target = positions[targetId];
        if (target) context.fillText('TARGET', target[0], target[1] - 48);
      }
      context.fillText(`${match.activeEvent.cardName}: ${match.activeEvent.effectText}`, width / 2, height / 2 - 72);
    }
    context.beginPath(); context.arc(width / 2, height / 2, 54, 0, Math.PI * 2); context.stroke();
    context.fillText(match.activeEvent ? 'RESOLVING' : selectionLabel(match), width / 2, height / 2 + 6);
    context.fillText(`DECK ${match.game.deck?.length ?? 0}`, width / 2, height / 2 + 28);
    if (match.status) context.fillText(match.status, width / 2, height / 2 + 82);
    const hand = match.game.players[match.localPlayerId ?? 0].hand;
    firstCardLeft = width / 2 - hand.length * 40 - 34;
    hand.forEach((card, index) => {
      const x = width / 2 - hand.length * 40 + index * 80;
      context.fillStyle = '#fff'; context.fillRect(x - 34, height - 62, 68, 48);
      context.fillStyle = '#10152a'; context.font = '12px sans-serif'; context.fillText(card.name, x, height - 34);
      if (card.id === match.game.players[localPlayerId].selected?.id) {
        context.strokeStyle = '#ffdf4d';
        context.lineWidth = 3;
        context.strokeRect(x - 34, height - 62, 68, 48);
      }
    });
  }

  canvas.addEventListener('click', (event) => {
    const hand = canvas.clientHeight - 70;
    if (event.offsetY < hand) return;
    select(Math.floor((event.offsetX - firstCardLeft) / 80));
  });

  return { draw, onCardSelect(listener) { select = listener; } };
}
