// Tiny Web Audio sound engine. No asset files: every sound is a short synthesized tone.
const MUTE_KEY = 'bug-dodger:muted';

const SOUNDS = {
  catch: [{ f: 660, d: 0.07 }, { f: 880, d: 0.09 }],
  hit: [{ f: 180, d: 0.18, type: 'sawtooth' }],
  coffee: [{ f: 440, d: 0.06 }, { f: 554, d: 0.06 }, { f: 660, d: 0.1 }],
  gameover: [{ f: 330, d: 0.2, type: 'triangle' }, { f: 247, d: 0.2, type: 'triangle' }, { f: 165, d: 0.4, type: 'triangle' }],
};

export function createAudio(store = globalThis.localStorage) {
  let ctx = null;
  let muted = false;
  try { muted = store?.getItem(MUTE_KEY) === '1'; } catch { /* storage unavailable */ }

  function ensureContext() {
    if (!ctx) {
      const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function play(name) {
    if (muted) return;
    const notes = SOUNDS[name];
    const c = notes && ensureContext();
    if (!c) return;
    let t = c.currentTime;
    for (const { f, d, type = 'square' } of notes) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + d);
      t += d;
    }
  }

  function toggleMute() {
    muted = !muted;
    try { store?.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* ignore */ }
    return muted;
  }

  return { play, toggleMute, isMuted: () => muted };
}
