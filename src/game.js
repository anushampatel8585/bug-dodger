// Pure game logic: no DOM, no canvas, no timers. Everything is driven by
// `update(state, dt, input)` so it can be unit-tested deterministically.

export const WIDTH = 480;
export const HEIGHT = 640;
export const PLAYER = { w: 70, h: 16, speed: 360, y: HEIGHT - 40 };
export const START_LIVES = 3;
export const POINTS_PER_LEVEL = 100;
export const COFFEE_SECONDS = 5;

export const ITEM_TYPES = {
  commit: { size: 22, points: 10 },
  bug: { size: 26, points: 0 },
  coffee: { size: 22, points: 0 },
};

// Small seedable PRNG (mulberry32) so tests and replays are reproducible.
export function makeRng(seed = Date.now() >>> 0) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createState(seed) {
  return {
    status: 'ready', // ready | playing | over
    player: { x: WIDTH / 2 - PLAYER.w / 2 },
    items: [],
    score: 0,
    lives: START_LIVES,
    level: 1,
    spawnTimer: 0,
    slowTimer: 0,
    rng: makeRng(seed),
    elapsed: 0,
  };
}

export function levelFor(score) {
  return 1 + Math.floor(score / POINTS_PER_LEVEL);
}

export function fallSpeed(level) {
  return 140 + (level - 1) * 25;
}

export function spawnInterval(level) {
  return Math.max(0.28, 0.9 - (level - 1) * 0.08);
}

export function pickType(rng, level) {
  const r = rng();
  const bugChance = Math.min(0.55, 0.3 + (level - 1) * 0.03);
  if (r < 0.05) return 'coffee';
  if (r < 0.05 + bugChance) return 'bug';
  return 'commit';
}

export function spawn(state) {
  const type = pickType(state.rng, state.level);
  const size = ITEM_TYPES[type].size;
  const x = state.rng() * (WIDTH - size);
  state.items.push({ type, x, y: -size, size });
}

function overlaps(item, player) {
  return (
    item.x < player.x + PLAYER.w &&
    item.x + item.size > player.x &&
    item.y < PLAYER.y + PLAYER.h &&
    item.y + item.size > PLAYER.y
  );
}

export function start(state) {
  if (state.status === 'playing') return state;
  const fresh = createState();
  Object.assign(state, fresh, { status: 'playing', rng: state.rng });
  return state;
}

// input: { dir: -1 | 0 | 1 }
export function update(state, dt, input = { dir: 0 }) {
  if (state.status !== 'playing') return state;
  dt = Math.min(dt, 0.05); // clamp huge frames (tab switches)
  state.elapsed += dt;

  const dir = Math.sign(input.dir || 0);
  state.player.x = Math.max(0, Math.min(WIDTH - PLAYER.w, state.player.x + dir * PLAYER.speed * dt));

  if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
  const speed = fallSpeed(state.level) * (state.slowTimer > 0 ? 0.5 : 1);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawn(state);
    state.spawnTimer = spawnInterval(state.level);
  }

  const remaining = [];
  for (const item of state.items) {
    item.y += speed * dt;
    if (overlaps(item, state.player)) {
      if (item.type === 'commit') state.score += ITEM_TYPES.commit.points;
      else if (item.type === 'coffee') state.slowTimer = COFFEE_SECONDS;
      else state.lives -= 1;
      continue;
    }
    if (item.y > HEIGHT) {
      // Missing a commit costs nothing; bugs that fall past are fine.
      continue;
    }
    remaining.push(item);
  }
  state.items = remaining;
  state.level = levelFor(state.score);

  if (state.lives <= 0) {
    state.lives = 0;
    state.status = 'over';
  }
  return state;
}
