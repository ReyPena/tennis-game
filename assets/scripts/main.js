import {
  BALL_RADIUS, COURT, PADDLE, WINNING_SCORE,
  createGame, movePlayerBy, movePlayerTo, pause, start, toCourtY, update, winner,
} from './game.js';
import { drawText, setLettering } from './lettering.js';

const canvas = document.getElementById('gameCanvas');
const context = canvas.getContext('2d');
const startButton = document.getElementById('start');
const pauseButton = document.getElementById('pause');
const status = document.getElementById('status');
const stick = document.getElementById('stick');

const KEYS = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };
const TOUCH_GAIN = 1.4;

const game = createGame();
const held = new Set();
let frame = 0;
let lastTime = 0;
let lastPlayerY = game.playerY;
let shownPhase = '';
let shownScore = '';
let dragY = null;

function draw() {
  context.setTransform(canvas.width / COURT.width, 0, 0, canvas.height / COURT.height, 0, 0);
  context.fillStyle = '#000';
  context.fillRect(0, 0, COURT.width, COURT.height);
  context.fillStyle = '#fff';

  drawText(context, 'Player 1', 200, 28, 3);
  drawText(context, 'PC', 600, 28, 3);
  drawText(context, String(game.playerScore), 200, 64, 10);
  drawText(context, String(game.computerScore), 600, 64, 10);

  context.fillRect(PADDLE.inset, game.playerY, PADDLE.width, PADDLE.height);
  context.fillRect(COURT.width - PADDLE.inset - PADDLE.width, game.computerY, PADDLE.width, PADDLE.height);

  if (game.phase === 'playing') {
    const { x, y } = game.ball;
    for (let top = 10; top < COURT.height; top += 40) context.fillRect(COURT.width / 2 - 2, top, 4, 20);
    context.fillRect(x - BALL_RADIUS, y - BALL_RADIUS, BALL_RADIUS * 2, BALL_RADIUS * 2);
    return;
  }

  const [title, hint] = {
    ready: [`First to ${WINNING_SCORE} wins`, 'Press start to play'],
    paused: ['Paused', 'Press resume to play on'],
    won: [winner(game) === 'player' ? 'Player 1 wins' : 'PC wins', 'Press play again'],
  }[game.phase];
  drawText(context, title, COURT.width / 2, 260, 7);
  drawText(context, hint, COURT.width / 2, 350, 4);
}

// Brings the buttons and the screen reader status in line with the game.
function refresh() {
  const { phase } = game;
  const score = `Player 1 ${game.playerScore}, PC ${game.computerScore}.`;
  if (phase === shownPhase && score === shownScore) return;

  if (phase !== shownPhase) {
    const playing = phase === 'playing';
    const pauseHadFocus = document.activeElement === pauseButton;
    setLettering(startButton.querySelector('.label'), {
      ready: 'Start', playing: 'Start', paused: 'Resume', won: 'Play again',
    }[phase]);
    startButton.disabled = playing;
    pauseButton.disabled = !playing;
    if (pauseHadFocus && !playing) startButton.focus();
  }

  status.textContent = {
    ready: '',
    playing: score,
    paused: `Paused. ${score}`,
    won: `${winner(game) === 'player' ? 'Player 1 wins' : 'PC wins'}. ${score}`,
  }[phase];
  shownPhase = phase;
  shownScore = score;
}

// The cabinet's joystick follows the player's paddle.
function tiltStick() {
  const moved = game.playerY - lastPlayerY;
  lastPlayerY = game.playerY;
  if (game.phase !== 'playing' || Math.abs(moved) < 0.5) stick.dataset.tilt = 'none';
  else stick.dataset.tilt = moved < 0 ? 'up' : 'down';
}

function tick(time) {
  let direction = 0;
  held.forEach((code) => { direction += KEYS[code]; });
  update(game, Math.max(0, time - lastTime) / 1000, Math.sign(direction));
  lastTime = time;
  tiltStick();
  refresh();
  draw();
  if (game.phase === 'playing') frame = requestAnimationFrame(tick);
}

function play() {
  if (game.phase === 'playing') return;
  start(game);
  canvas.focus({ preventScroll: true });
  lastPlayerY = game.playerY;
  lastTime = performance.now();
  refresh();
  frame = requestAnimationFrame(tick);
}

function stop() {
  held.clear();
  if (game.phase !== 'playing') return;
  cancelAnimationFrame(frame);
  pause(game);
  tiltStick();
  refresh();
  draw();
}

startButton.addEventListener('click', play);
pauseButton.addEventListener('click', stop);
canvas.addEventListener('click', play);

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const onControl = event.target.closest?.('button, a');
  if (event.code in KEYS) {
    held.add(event.code);
    event.preventDefault();
  } else if (event.repeat) {
    return;
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (game.phase === 'playing') stop();
    else if (game.phase === 'paused') play();
  } else if ((event.code === 'Space' || event.code === 'Enter') && !onControl) {
    event.preventDefault();
    if (game.phase !== 'playing') play();
    else if (event.code === 'Space') stop();
  }
});
window.addEventListener('keyup', (event) => held.delete(event.code));

// A mouse sets the paddle directly. A finger drags it from wherever it touches,
// so the hand does not have to cover the court.
window.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' && event.isPrimary) dragY = event.clientY;
});
window.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  if (event.pointerType === 'mouse') {
    movePlayerTo(game, toCourtY(event.clientY, rect));
  } else if (event.isPrimary && dragY !== null) {
    movePlayerBy(game, ((event.clientY - dragY) / rect.height) * COURT.height * TOUCH_GAIN);
    dragY = event.clientY;
  }
});
['pointerup', 'pointercancel'].forEach((type) => {
  window.addEventListener(type, (event) => { if (event.isPrimary) dragY = null; });
});

window.addEventListener('blur', stop);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

new ResizeObserver(() => {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  draw();
}).observe(canvas);

document.querySelectorAll('[data-lettering]').forEach((element) => setLettering(element));
refresh();
