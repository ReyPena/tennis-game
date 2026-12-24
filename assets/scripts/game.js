// Game rules only: no DOM and no drawing, so it can be tested in Node.
// Distances are in court units (the court is 800 x 600), speeds in units per second.

export const COURT = { width: 800, height: 600 };
export const PADDLE = { width: 12, height: 100, inset: 20 };
export const BALL_RADIUS = 10;
export const WINNING_SCORE = 3;

const BALL_SPEED = 300;
const SPIN = 10.5; // vertical speed gained per unit away from the paddle's centre
const MAX_BALL_SPEED_Y = 525;
const PLAYER_KEY_SPEED = 480;
// Slower than a steep shot, so an edge hit can beat the computer.
const COMPUTER_SPEED = 260;
const COMPUTER_DEAD_ZONE = 35;
const SERVE_DELAY = 0.7;
const MAX_STEP = 1 / 240;
const MAX_FRAME = 0.1;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clampPaddle = (y) => clamp(y, 0, COURT.height - PADDLE.height);

export function createGame(random = Math.random) {
  const centred = (COURT.height - PADDLE.height) / 2;
  const game = {
    phase: 'ready', // ready | playing | paused | won
    playerY: centred,
    computerY: centred,
    playerScore: 0,
    computerScore: 0,
    ball: null,
    serveIn: 0,
    random,
  };
  serve(game, -1);
  return game;
}

function serve(game, direction) {
  game.ball = {
    x: COURT.width / 2,
    y: COURT.height / 2,
    vx: BALL_SPEED * direction,
    vy: (game.random() * 2 - 1) * 150,
  };
  game.serveIn = SERVE_DELAY;
}

// Starts a match, resumes a paused one, or begins a new one after a win.
export function start(game) {
  if (game.phase === 'playing') return;
  if (game.phase === 'won') Object.assign(game, createGame(game.random));
  game.phase = 'playing';
}

export function pause(game) {
  if (game.phase === 'playing') game.phase = 'paused';
}

export function movePlayerTo(game, centreY) {
  if (game.phase === 'playing') game.playerY = clampPaddle(centreY - PADDLE.height / 2);
}

export function movePlayerBy(game, distance) {
  if (game.phase === 'playing') game.playerY = clampPaddle(game.playerY + distance);
}

// Converts a pointer position to court units, whatever size the canvas is shown at.
export function toCourtY(clientY, rect) {
  return ((clientY - rect.top) / rect.height) * COURT.height;
}

export function winner(game) {
  if (game.playerScore >= WINNING_SCORE) return 'player';
  if (game.computerScore >= WINNING_SCORE) return 'computer';
  return null;
}

// Advances the game. `keyDirection` is -1 (up), 0 or 1 (down).
export function update(game, seconds, keyDirection = 0) {
  let left = Math.min(seconds, MAX_FRAME);
  // Small steps keep the ball from jumping through a paddle at low frame rates.
  while (left > 1e-9 && game.phase === 'playing') {
    const dt = Math.min(left, MAX_STEP);
    step(game, dt, keyDirection);
    left -= dt;
  }
}

function step(game, dt, keyDirection) {
  movePlayerBy(game, keyDirection * PLAYER_KEY_SPEED * dt);

  if (game.serveIn > 0) {
    game.serveIn -= dt;
    return;
  }

  moveComputer(game, dt);

  const { ball } = game;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.y < BALL_RADIUS) {
    ball.y = BALL_RADIUS;
    ball.vy = Math.abs(ball.vy);
  } else if (ball.y > COURT.height - BALL_RADIUS) {
    ball.y = COURT.height - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy);
  }

  const playerFace = PADDLE.inset + PADDLE.width;
  const computerFace = COURT.width - playerFace;

  // The ball's edge touches the paddle, and its centre has not yet gone past.
  if (ball.vx < 0 && ball.x >= playerFace && ball.x - BALL_RADIUS <= playerFace) {
    if (hitPaddle(ball, game.playerY)) ball.x = playerFace + BALL_RADIUS;
  } else if (ball.vx > 0 && ball.x <= computerFace && ball.x + BALL_RADIUS >= computerFace) {
    if (hitPaddle(ball, game.computerY)) ball.x = computerFace - BALL_RADIUS;
  }

  if (ball.x < -BALL_RADIUS) score(game, 'computerScore');
  else if (ball.x > COURT.width + BALL_RADIUS) score(game, 'playerScore');
}

function hitPaddle(ball, paddleY) {
  const offset = ball.y - (paddleY + PADDLE.height / 2);
  if (Math.abs(offset) > PADDLE.height / 2 + BALL_RADIUS) return false;
  ball.vx = -ball.vx;
  ball.vy = clamp(offset * SPIN, -MAX_BALL_SPEED_Y, MAX_BALL_SPEED_Y);
  return true;
}

function moveComputer(game, dt) {
  const offset = game.ball.y - (game.computerY + PADDLE.height / 2);
  if (Math.abs(offset) <= COMPUTER_DEAD_ZONE) return;
  game.computerY = clampPaddle(game.computerY + Math.sign(offset) * COMPUTER_SPEED * dt);
}

function score(game, side) {
  game[side] += 1;
  // The next serve goes towards whoever won the point.
  serve(game, side === 'playerScore' ? -1 : 1);
  if (winner(game)) game.phase = 'won';
}
