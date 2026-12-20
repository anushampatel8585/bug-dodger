import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WIDTH, HEIGHT, PLAYER, START_LIVES, COFFEE_SECONDS,
  createState, start, update, levelFor, fallSpeed, spawnInterval, makeRng,
} from '../src/game.js';
import { loadHighScore, saveHighScore } from '../src/storage.js';

function playing(seed = 1) {
  const s = createState(seed);
  start(s);
  s.spawnTimer = 999; // disable random spawns unless a test wants them
  return s;
}
const item = (type, x, y, size = 22) => ({ type, x, y, size });
const playerCenterX = (s) => s.player.x + PLAYER.w / 2 - 11;

test('rng is deterministic for a seed', () => {
  const a = makeRng(42), b = makeRng(42);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('update does nothing until the game starts', () => {
  const s = createState(1);
  update(s, 0.016, { dir: 1 });
  assert.equal(s.status, 'ready');
  assert.equal(s.elapsed, 0);
});

test('player moves and is clamped to the screen', () => {
  const s = playing();
  for (let i = 0; i < 200; i++) update(s, 0.016, { dir: -1 });
  assert.equal(s.player.x, 0);
  for (let i = 0; i < 400; i++) update(s, 0.016, { dir: 1 });
  assert.equal(s.player.x, WIDTH - PLAYER.w);
});

test('catching a commit scores 10 points', () => {
  const s = playing();
  s.items.push(item('commit', playerCenterX(s), PLAYER.y - 5));
  update(s, 0.016);
  assert.equal(s.score, 10);
  assert.equal(s.items.length, 0);
});

test('hitting a bug costs a life; three bugs end the game', () => {
  const s = playing();
  for (let i = 0; i < START_LIVES; i++) {
    s.items.push(item('bug', playerCenterX(s), PLAYER.y - 5, 26));
    update(s, 0.016);
  }
  assert.equal(s.lives, 0);
  assert.equal(s.status, 'over');
});

test('coffee slows items and expires', () => {
  const s = playing();
  s.items.push(item('coffee', playerCenterX(s), PLAYER.y - 5));
  update(s, 0.016);
  assert.ok(s.slowTimer > 0);
  const fresh = item('commit', 0, 0);
  s.items.push(fresh);
  update(s, 0.016);
  assert.ok(Math.abs(fresh.y - fallSpeed(1) * 0.5 * 0.016) < 1e-9);
  update(s, 0.05);
  for (let i = 0; i < COFFEE_SECONDS / 0.05 + 2; i++) update(s, 0.05);
  assert.equal(s.slowTimer, 0);
});

test('items that fall off screen are removed without penalty', () => {
  const s = playing();
  s.items.push(item('bug', 0, HEIGHT + 1));
  update(s, 0.016);
  assert.equal(s.items.length, 0);
  assert.equal(s.lives, START_LIVES);
});

test('difficulty ramps with level', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(100), 2);
  assert.ok(fallSpeed(5) > fallSpeed(1));
  assert.ok(spawnInterval(5) < spawnInterval(1));
  assert.ok(spawnInterval(99) >= 0.28);
});

test('same seed produces the same game', () => {
  const run = () => {
    const s = createState(7);
    start(s);
    for (let i = 0; i < 300; i++) update(s, 0.016, { dir: i % 60 < 30 ? 1 : -1 });
    return [s.score, s.lives, s.items.length];
  };
  assert.deepEqual(run(), run());
});

test('restart resets score and lives', () => {
  const s = playing();
  s.score = 50; s.lives = 0; s.status = 'over';
  start(s);
  assert.equal(s.status, 'playing');
  assert.equal(s.score, 0);
  assert.equal(s.lives, START_LIVES);
});

test('high score storage keeps the best and survives bad storage', () => {
  const data = {};
  const store = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  assert.equal(loadHighScore(store), 0);
  assert.equal(saveHighScore(40, store), 40);
  assert.equal(saveHighScore(10, store), 40);
  const broken = { getItem() { throw new Error('nope'); }, setItem() { throw new Error('nope'); } };
  assert.equal(loadHighScore(broken), 0);
  assert.doesNotThrow(() => saveHighScore(5, broken));
});
