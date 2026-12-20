import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffEvents } from '../src/events.js';

const base = { score: 0, lives: 3, slowTimer: 0, status: 'playing' };

test('no change gives no events', () => {
  assert.deepEqual(diffEvents(base, { ...base }), []);
});

test('detects catch, hit and coffee', () => {
  assert.deepEqual(diffEvents(base, { ...base, score: 10 }), ['catch']);
  assert.deepEqual(diffEvents(base, { ...base, lives: 2 }), ['hit']);
  assert.deepEqual(diffEvents(base, { ...base, slowTimer: 5 }), ['coffee']);
});

test('game over after the last life is lost', () => {
  const last = { ...base, lives: 1 };
  assert.deepEqual(diffEvents(last, { ...last, lives: 0, status: 'over' }), ['hit', 'gameover']);
});

test('starting a new game is silent', () => {
  const over = { score: 50, lives: 0, slowTimer: 0, status: 'over' };
  assert.deepEqual(diffEvents(over, base), []);
});
