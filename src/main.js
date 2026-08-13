import { createGame } from './engine.js';

export function resizeCanvas(canvas, scale = window.devicePixelRatio || 1) {
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
}

function draw(canvas, game) {
  const context = canvas.getContext('2d');
  const scale = canvas.width / canvas.clientWidth;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  const { clientWidth: width, clientHeight: height } = canvas;
  context.fillStyle = '#10152a';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#fff';
  context.font = '20px sans-serif';
  context.textAlign = 'center';
  context.fillText('Rainbow Showdown', width / 2, 48);
  context.fillText('Target Wheel preview', width / 2, height / 2);
  context.font = '16px sans-serif';
  context.fillText(`You: ${game.players[0].hand.map((card) => card.name).join(' · ')}`, width / 2, height - 40);
}

if (typeof document !== 'undefined') {
  const canvas = document.querySelector('#game');
  if (canvas) {
    const game = createGame(Date.now(), ['human', 'bot', 'bot', 'bot']);
    const render = () => {
      resizeCanvas(canvas);
      draw(canvas, game);
    };
    addEventListener('resize', render);
    render();
  }
}
