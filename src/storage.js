const KEY = 'bug-dodger:highscore';

export function loadHighScore(store = globalThis.localStorage) {
  try {
    const n = Number.parseInt(store?.getItem(KEY) ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score, store = globalThis.localStorage) {
  const best = Math.max(score, loadHighScore(store));
  try {
    store?.setItem(KEY, String(best));
  } catch {
    // Storage may be unavailable (private mode); the game still works.
  }
  return best;
}
