import { advanceReveal, lockRound, selectLocalCard, startLocalMatch } from './match.js';
import { startOnlineSession } from './online.js';
import { createRenderer } from './render.js';

export function resizeCanvas(canvas, scale = window.devicePixelRatio || 1) {
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
}

export function onlineSettings(search) {
  const relayUrl = new URLSearchParams(search).get('relay');
  return relayUrl ? { relayUrl } : null;
}

if (typeof document !== 'undefined') {
  const canvas = document.querySelector('#game');
  const relayInput = document.querySelector('#relay');
  const onlineButton = document.querySelector('#online');
  const offlineButton = document.querySelector('#offline');
  onlineButton?.addEventListener('click', () => {
    const relay = relayInput.value.trim();
    if (relay) location.search = `?relay=${encodeURIComponent(relay)}`;
  });
  offlineButton?.addEventListener('click', () => { location.search = ''; });
  if (canvas) {
    let match = startLocalMatch();
    let connection = null;
    let playerId = 0;
    const settings = onlineSettings(location.search);
    const isOnline = Boolean(settings);
    if (settings) {
      const clientId = crypto.randomUUID();
      const beginOnline = () => startOnlineSession({
        ...settings,
        clientId,
        onState: (game) => {
          match = {
            game,
            deadline: Date.now() + 5000,
            localPlayerId: playerId,
            status: '',
            activeEvent: game.activeEvent ?? null,
            revealStart: game.revealStart,
            revealFinished: game.revealFinished ?? false
          };
        },
        onSeat: (seat) => { playerId = seat; match.localPlayerId = seat; },
        onClose: () => { connection = null; match.status = 'Host left. Rejoining...'; beginOnline(); },
        onEnd: (winners) => { match.status = `Winners: ${winners.map((id) => id + 1).join(', ')}`; },
        onError: (message) => { match.status = message; }
      }).then((session) => { connection = session; }).catch(() => {});
      match.status = 'Waiting for players';
      beginOnline();
    }
    const renderer = createRenderer(canvas);
    renderer.onCardSelect((index) => {
      const card = match.game.players[playerId].hand[index];
      if (card && connection) connection.choose(playerId, card.id);
      else if (card) selectLocalCard(match, card.id);
    });
    const render = () => {
      if (connection) connection.tick(Date.now());
      if (!isOnline && match.activeEvent) advanceReveal(match);
      if (!isOnline && !match.activeEvent && match.game.phase === 'select' && Date.now() >= match.deadline) lockRound(match);
      resizeCanvas(canvas);
      renderer.draw(match);
    };
    addEventListener('resize', render);
    setInterval(render, 50);
  }
}
