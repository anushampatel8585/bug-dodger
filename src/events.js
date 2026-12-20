// Pure helper: compares two snapshots of {score, lives, slowTimer, status}
// and returns the list of sound-worthy events that happened between them.
export function snapshot(state) {
  return { score: state.score, lives: state.lives, slowTimer: state.slowTimer, status: state.status };
}

export function diffEvents(prev, next) {
  const events = [];
  if (prev.status !== 'playing' && next.status === 'playing') return events; // fresh start
  if (next.score > prev.score) events.push('catch');
  if (next.lives < prev.lives) events.push('hit');
  if (next.slowTimer > prev.slowTimer) events.push('coffee');
  if (prev.status === 'playing' && next.status === 'over') events.push('gameover');
  return events;
}
