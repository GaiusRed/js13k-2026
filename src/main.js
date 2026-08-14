import { advanceReveal, lockRound, selectLocalCard, startLocalMatch } from './match.js';
import { startOnlineSession } from './online.js';
import { createRenderer } from './render.js';
import { createScreenController } from './ui.js';

export function resizeCanvas(canvas, scale = window.devicePixelRatio || 1) {
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
}

export function onlineSettings(search) {
  const relayUrl = new URLSearchParams(search).get('relay');
  return relayUrl ? { relayUrl } : null;
}

export function botRoundReady(match, now) {
  return !match.isOnline && Boolean(match.botRoundDeadline) && now >= match.botRoundDeadline;
}

export function formatMatchResult(game) {
  const winners = game.winners.map((id) => `PLAYER ${id + 1}`).join(', ');
  const finalLife = game.players.map((player, index) => `P${(player.id ?? index) + 1}: ${player.life}`).join(' · ');
  return {
    heading: game.winners.includes(0) ? 'VICTORY' : 'DEFEAT',
    summary: `WINNER\n${winners}\n\nFINAL LIFE\n${finalLife}`
  };
}

if (typeof document !== 'undefined') {
  const canvas = document.querySelector('#game');
  if (canvas) {
    let match = startLocalMatch();
    let connection = null;
    let playerId = 0;
    const settings = onlineSettings(location.search);
    const isOnline = Boolean(settings);
    const screens = [...document.querySelectorAll('[data-screen]')];
    const resultDialog = document.querySelector('[data-result-dialog]');
    const resultHeading = document.querySelector('[data-result-heading]');
    const resultSummary = document.querySelector('[data-result-summary]');
    const renderScreen = (screen) => screens.forEach((element) => { element.hidden = element.dataset.screen !== screen; });
    const controller = createScreenController({
      onStartSolo: () => { match = startLocalMatch(); resultDialog.hidden = true; },
      onReplay: () => { match = startLocalMatch(); resultDialog.hidden = true; },
      onReturnMenu: () => { connection?.close(); connection = null; resultDialog.hidden = true; }
    });
    document.querySelectorAll('[data-action]').forEach((button) => button.addEventListener('click', () => {
      const action = button.dataset.action;
      if (action === 'open-mode') controller.show('mode');
      if (action === 'start-solo') controller.startSolo();
      if (action === 'open-help') controller.openHelp();
      if (action === 'main-menu') controller.returnMenu();
      if (action === 'replay') controller.replay();
      renderScreen(controller.screen());
    }));
    renderScreen(isOnline ? 'match' : controller.screen());
    if (settings) {
      const clientId = crypto.randomUUID();
      const beginOnline = () => startOnlineSession({
        ...settings,
        clientId,
        onState: (game) => {
          match = {
            game,
            deadline: Date.now() + 30000,
            isOnline: true,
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
      const now = Date.now();
      if (connection) connection.tick(now);
      if (botRoundReady(match, now)) {
        match.botRoundDeadline = null;
        lockRound(match);
      }
      if (!isOnline && match.activeEvent) advanceReveal(match, now);
      if (!isOnline && match.game.phase === 'finished' && match.revealFinished && resultDialog.hidden) {
        const result = formatMatchResult(match.game);
        resultHeading.textContent = result.heading;
        resultSummary.textContent = result.summary;
        resultDialog.hidden = false;
      }
      resizeCanvas(canvas);
      renderer.draw(match);
    };
    addEventListener('resize', render);
    setInterval(render, 50);
  }
}
