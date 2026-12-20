import { WIDTH, HEIGHT, PLAYER, createState, start, update, COFFEE_SECONDS } from './game.js';
import { loadHighScore, saveHighScore } from './storage.js';
import { createAudio } from './audio.js';
import { snapshot, diffEvents } from './events.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH;
canvas.height = HEIGHT;

const state = createState();
const audio = createAudio();
let best = loadHighScore();
const keys = new Set();
let pointerX = null;

function direction() {
  let dir = 0;
  if (keys.has('ArrowLeft') || keys.has('a')) dir -= 1;
  if (keys.has('ArrowRight') || keys.has('d')) dir += 1;
  if (dir === 0 && pointerX !== null) {
    const center = state.player.x + PLAYER.w / 2;
    if (Math.abs(pointerX - center) > 6) dir = pointerX > center ? 1 : -1;
  }
  return dir;
}

function begin() {
  start(state);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key);
  if (e.key === 'm' || e.key === 'M') audio.toggleMute();
  if ((e.key === ' ' || e.key === 'Enter') && state.status !== 'playing') begin();
});
window.addEventListener('keyup', (e) => keys.delete(e.key));

function toGameX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / rect.width) * WIDTH;
}
canvas.addEventListener('pointerdown', (e) => {
  pointerX = toGameX(e.clientX);
  if (state.status !== 'playing') begin();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons || e.pointerType === 'mouse') pointerX = toGameX(e.clientX);
});
canvas.addEventListener('pointerleave', () => (pointerX = null));
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'mouse') pointerX = null;
});

const COLORS = { commit: '#3fb950', bug: '#f85149', coffee: '#d29922' };
const GLYPH = { commit: '+', bug: '☠', coffee: '☕' };

function drawText(text, x, y, size = 18, align = 'left', color = '#e6edf3') {
  ctx.font = `${size}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function render() {
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (const item of state.items) {
    ctx.fillStyle = COLORS[item.type];
    ctx.beginPath();
    ctx.roundRect(item.x, item.y, item.size, item.size, 5);
    ctx.fill();
    drawText(GLYPH[item.type], item.x + item.size / 2, item.y + item.size - 5, 15, 'center', '#0d1117');
  }

  ctx.fillStyle = state.slowTimer > 0 ? '#d29922' : '#58a6ff';
  ctx.fillRect(state.player.x, PLAYER.y, PLAYER.w, PLAYER.h);

  drawText(`Commits: ${state.score}`, 12, 26);
  drawText(`Best: ${Math.max(best, state.score)}`, WIDTH / 2, 26, 18, 'center', '#8b949e');
  drawText(audio.isMuted() ? 'Muted (M)' : 'Sound on (M)', 12, HEIGHT - 12, 12, 'left', '#8b949e');
  drawText(`Lv ${state.level}  ${'♥'.repeat(state.lives)}`, WIDTH - 12, 26, 18, 'right');
  if (state.slowTimer > 0) {
    drawText(`Coffee ${state.slowTimer.toFixed(1)}s / ${COFFEE_SECONDS}s`, WIDTH / 2, 50, 14, 'center', '#d29922');
  }

  if (state.status !== 'playing') {
    ctx.fillStyle = 'rgba(13,17,23,0.85)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (state.status === 'over') {
      drawText('Build failed', WIDTH / 2, 240, 34, 'center', '#f85149');
      drawText(`Commits shipped: ${state.score}`, WIDTH / 2, 285, 20, 'center');
      drawText(`Best: ${best}`, WIDTH / 2, 315, 18, 'center', '#8b949e');
    } else {
      drawText('Bug Dodger', WIDTH / 2, 240, 34, 'center', '#58a6ff');
      drawText('Catch commits, dodge bugs, grab coffee', WIDTH / 2, 280, 15, 'center', '#8b949e');
    }
    drawText('Press Space / Tap to play', WIDTH / 2, 380, 18, 'center');
    drawText('Move: ← → or A / D or drag', WIDTH / 2, 410, 14, 'center', '#8b949e');
  }
}

let last = performance.now();
let wasPlaying = false;
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  const before = snapshot(state);
  update(state, dt, { dir: direction() });
  for (const name of diffEvents(before, snapshot(state))) audio.play(name);
  if (wasPlaying && state.status === 'over') best = saveHighScore(state.score);
  wasPlaying = state.status === 'playing';
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for debugging / automated tests in the browser.
window.__game = state;
