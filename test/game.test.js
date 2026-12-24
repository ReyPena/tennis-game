import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BALL_RADIUS, COURT, PADDLE, WINNING_SCORE,
  createGame, movePlayerBy, movePlayerTo, pause, start, toCourtY, update, winner,
} from '../assets/scripts/game.js';

const FRAME = 1 / 60;
const FACE = PADDLE.inset + PADDLE.width;

// A match in progress with the serve delay already over.
function rally(ball = {}) {
  const game = createGame(() => 0.5);
  start(game);
  game.serveIn = 0;
  Object.assign(game.ball, ball);
  return game;
}

// Repeatable random numbers (mulberry32).
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('pointer position is scaled to the court', () => {
  const rect = { top: 100, height: 300 };
  assert.equal(toCourtY(100, rect), 0);
  assert.equal(toCourtY(250, rect), COURT.height / 2);
  assert.equal(toCourtY(400, rect), COURT.height);
});

test('the ball bounces when its edge touches a wall', () => {
  for (const [y, vy] of [[15, -300], [COURT.height - 15, 300]]) {
    const game = rally({ y, vy });
    for (let i = 0; i < 10; i += 1) {
      update(game, FRAME);
      assert.ok(game.ball.y >= BALL_RADIUS && game.ball.y <= COURT.height - BALL_RADIUS);
    }
    assert.equal(Math.sign(game.ball.vy), -Math.sign(vy));
  }
});

test('the ball bounces off the front of either paddle without overlapping it', () => {
  for (const direction of [-1, 1]) {
    const game = rally({ x: 400, y: 300, vx: 300 * direction, vy: 0 });
    for (let i = 0; i < 120; i += 1) {
      update(game, FRAME);
      assert.ok(game.ball.x - BALL_RADIUS >= FACE && game.ball.x + BALL_RADIUS <= COURT.width - FACE);
    }
    assert.equal(Math.sign(game.ball.vx), -direction);
    assert.equal(game.playerScore + game.computerScore, 0);
  }
});

test('hitting with the end of the paddle angles the ball', () => {
  const game = rally({ x: FACE + 12, y: 340, vx: -300, vy: 0 });
  update(game, FRAME);
  assert.ok(game.ball.vx > 0);
  assert.ok(game.ball.vy > 300);
});

test('movement does not depend on the frame rate', () => {
  const run = (fps) => {
    const game = rally({ x: 400, y: 300, vx: 300, vy: 90 });
    for (let i = 0; i < fps; i += 1) update(game, 1 / fps, 1);
    return game;
  };
  const slow = run(30);
  const fast = run(120);
  assert.ok(Math.abs(slow.ball.x - fast.ball.x) < 0.01);
  assert.ok(Math.abs(slow.playerY - fast.playerY) < 0.01);
});

test('paddles stay on the court and only move during play', () => {
  const game = createGame();
  movePlayerTo(game, 0);
  assert.equal(game.playerY, 250);
  start(game);
  movePlayerTo(game, -500);
  assert.equal(game.playerY, 0);
  movePlayerBy(game, 5000);
  assert.equal(game.playerY, COURT.height - PADDLE.height);
});

test('pausing freezes the match and starting resumes it', () => {
  const game = rally();
  update(game, FRAME);
  pause(game);
  const before = structuredClone(game.ball);
  update(game, 1);
  assert.deepEqual(game.ball, before);
  start(game);
  update(game, FRAME);
  assert.notEqual(game.ball.x, before.x);
});

test('a missed ball scores, and the third point ends the match', () => {
  const game = rally();
  for (let point = 1; point <= WINNING_SCORE; point += 1) {
    assert.equal(game.phase, 'playing');
    game.playerY = 0;
    game.serveIn = 0;
    Object.assign(game.ball, { x: 40, y: 500, vx: -300, vy: 0 });
    for (let i = 0; i < 15; i += 1) update(game, FRAME);
    assert.equal(game.computerScore, point);
  }
  assert.equal(game.phase, 'won');
  assert.equal(winner(game), 'computer');

  update(game, 1);
  assert.equal(game.computerScore, WINNING_SCORE);

  start(game);
  assert.equal(game.phase, 'playing');
  assert.equal(game.playerScore + game.computerScore, 0);
});

test('the computer can be beaten, but beats a player who does not move', () => {
  const playMatch = (seed, aim) => {
    const random = seeded(seed);
    const game = createGame(random);
    start(game);
    let offset = 0;
    let towards = false;
    for (let i = 0; i < 60 * 600 && game.phase === 'playing'; i += 1) {
      const incoming = game.ball.vx < 0;
      if (incoming && !towards) offset = (random() * 2 - 1) * aim;
      towards = incoming;
      const gap = game.ball.y + offset - (game.playerY + PADDLE.height / 2);
      update(game, FRAME, aim && Math.abs(gap) > 8 ? Math.sign(gap) : 0);
    }
    return winner(game);
  };
  const wins = (aim) => {
    let count = 0;
    for (let seed = 1; seed <= 100; seed += 1) count += playMatch(seed, aim) === 'player' ? 1 : 0;
    return count;
  };
  const careless = wins(0);
  const skilled = wins(50); // tracks the ball and hits with varied parts of the paddle
  assert.ok(skilled >= 60, `skilled player won ${skilled}`);
  assert.ok(careless <= 20, `still player won ${careless}`);
});
