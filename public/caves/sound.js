// Sounds of a cave, made on the spot: single drops with the echo of the hall they fall in, and the rush of a fall or a stream (public/waterworks/sound.js).
import { createRoar } from '../waterworks/sound.js';
import { fallsOf } from './water.js';
import { partAt } from './rock.js';

const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };

/** One drop into water: a short rising tone and its echoes. room: height of the hall in metres */
export function drop(room, loud = .06) {
  const c = context();
  if (!c) return false;
  const f = 700 + Math.random() * 900, late = Math.min(.42, .05 + room * .014), dull = c.createBiquadFilter();
  dull.type = 'lowpass'; dull.frequency.value = 5200; dull.connect(c.destination);
  for (let i = 0; i < 4; i++) {
    const t = c.currentTime + i * late * (1 + i * .13), o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.9, t + .045);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud * .42 ** i, t + .004);
    g.gain.exponentialRampToValueAtTime(.0002, t + .11 + room * .004);
    o.connect(g).connect(dull); o.start(t); o.stop(t + .2 + room * .004);
    o.onended = () => { g.disconnect(); if (i === 3) dull.disconnect(); };
  }
  return true;
}

export function createCaveSound(R) {
  const roar = createRoar(), falls = fallsOf(R), dry = R.cave.rock === 'mine' ? 3 : 1;
  let wait = 1;
  return {
    step(dt, s) {
      if ((wait -= dt) > 0) return;
      wait = (.5 + Math.random() * 2.6) * dry;
      drop(R.h(s), .025 + .05 * Math.random());
      const k = partAt(R, s).k, near = falls.reduce((a, f) => Math.min(a, Math.abs(f.at - s)), 1e9);
      if (near < 70) roar.set(.25 + .06 * (falls[0].h || 2), near * 4);
      else roar.set(k === 'river' ? .06 : 0, 40);
    },
    stop: () => roar.stop(),
  };
}
