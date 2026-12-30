// Surfers: they sit in the line-up outside the breaking waves, let some go by, paddle for one, ride its face along the shore and paddle out again. The waves are
// those that the ground shader draws (waves.js). Pure: createSurfer() is a rule with a place on the beach, poseSurfer() writes its bones.
// ESTIMATED: speeds (paddling out 1.2 m/s, along the wave 2.6 m/s), one wave in three is taken, one ride in four ends in a fall.
import { hash } from '../../nature/kit.js';
import { BEAT, breaking, crestAt, nextWave, phase, speedAt } from '../waves.js';
import { HIP, SHOULDER } from './figures.js';

const { sin, cos, max, min, floor, PI } = Math;
export const OUT = 1.2;
export const PADDLE = .55; // share of the speed of the wave: it has to catch up
const ALONG = 2.6;
const SHALLOW = 6; // metres from the shore where a ride ends
const AHEAD = .045; // waves: a board runs this much before the crest
const START = 2.6; // seconds of paddling before the crest is there

/** Metres from the shore at which surfers wait on a sea with this surge */
export const lineUp = surge => max(22, min(80, breaking(surge) + 14));

/** Where a rider on wave n stands when the wave has moved on: one step of the search along d */
export function onWave(n, beat, d) {
  const lag = n - AHEAD - phase(beat, d);
  return d + lag * (11 + .06 * d) ** 2 / 11;
}

/**
 * seed: draws the habits. s: metres along the beach it calls its own. The state: { mode: 'sit' | 'paddle' | 'ride' | 'out' | 'fall', s, d, t }.
 * step(dt, water): water.beatAt(s, d) the phase of the shore there with the time in it, water.surge
 */
export function createSurfer(seed, s) {
  const draw = q => hash(seed, q, 131);
  const home = { s, off: draw(1) * 14 };
  const u = { mode: 'sit', s, d: 0, t: draw(2) * 9, way: draw(3) < .5 ? -1 : 1, n: 0, turn: 0, rides: 0 };
  const go = mode => {
    u.mode = mode;
    u.t = 0;
  };
  u.step = (dt, water) => {
    const line = lineUp(water.surge) + home.off;
    if (!u.d) u.d = line;
    const beat = water.beatAt(u.s, u.d);
    u.t += dt;
    if (u.mode === 'sit') {
      u.d += max(-OUT * dt, min(OUT * dt, line - u.d));
      u.s += max(-.5 * dt, min(.5 * dt, home.s - u.s));
      const { n, wait } = nextWave(beat, u.d);
      if (u.t > 3 && wait < START && wait > START - .5 && u.n !== n) {
        u.n = n;
        if (hash(seed, n, 7) < .34) go('paddle');
      }
    } else if (u.mode === 'paddle') {
      u.d -= PADDLE * speedAt(u.d) * min(1, u.t / 1.5) * dt;
      if (crestAt(beat, u.n) <= u.d + 1.5) {
        go('ride');
        u.long = 3 + 9 * hash(seed, u.n, 8);
      } else if (u.t > 7) go('out');
    } else if (u.mode === 'ride') {
      const d = onWave(u.n, beat, u.d);
      u.d = max(SHALLOW - 1, u.d + max(-6 * dt, min(1 * dt, d - u.d)));
      u.s += u.way * ALONG * min(1, u.t) * dt;
      if (u.d < SHALLOW || u.t > u.long && hash(seed, u.n, 9) < .25) {
        go('fall');
        u.rides++;
      }
    } else if (u.mode === 'fall') {
      if (u.t > 2.5) go('out');
    } else {
      u.d += OUT * dt;
      u.s += max(-.9 * dt, min(.9 * dt, home.s - u.s));
      if (u.d >= line) {
        go('sit');
        u.way = hash(seed, floor(u.rides), 10) < .5 ? -1 : 1;
      }
    }
    return u;
  };
  return u;
}

/** Writes the six bones. R: puppet(), b: first bone, at: { x, y, z } of the board in the frame of the mesh, sea: yaw out to sea, the end of the line of the beach is to the right of who looks at the land */
export function poseSurfer(R, b, u, at, sea, t) {
  const bob = .05 * sin(t * 1.1 + b);
  const { x, z } = at;
  const y = at.y + bob;
  const land = sea + PI;
  if (u.mode === 'fall') {
    // the board floats free, the head comes up beside it
    R.put(b, x, y, z, land + .8 + u.t * .3, .05 * sin(t * 2), .12 * sin(t * 1.7));
    R.body(b + 1, x + 1.1 * cos(sea), y - 1.35 + .25 * min(1, u.t), z - 1.1 * sin(sea), land, 0, 0);
    R.limb(b + 2, .2, SHOULDER, 0, -1.4 + .4 * sin(t * 4), .5);
    R.limb(b + 3, -.2, SHOULDER, 0, -1.4 - .4 * sin(t * 4), -.5);
    R.hide(b + 4, 2);
    return;
  }
  if (u.mode === 'ride') {
    // sideways on the board, knees bent, arms out; the board runs down the face and along it
    const way = land - u.way * .85 * min(1, u.t);
    const up = min(1, u.t / .9);
    const dip = .2 + .06 * sin(t * 2.2 + b);
    R.put(b, x, y + .03, z, way, .06, u.way * -.12);
    R.body(b + 1, x, y + .1 - dip * up - .5 * (1 - up), z, way + PI / 2, .3 + .9 * (1 - up), .1 * sin(t * 1.9));
    R.limb(b + 2, .2, SHOULDER, 0, -.4, 1.25 + .2 * sin(t * 2.6));
    R.limb(b + 3, -.2, SHOULDER, 0, -.4, -1.05 + .2 * sin(t * 2.3));
    R.limb(b + 4, .1, HIP, 0, -.55, .42);
    R.limb(b + 5, -.1, HIP, 0, -.55, -.42);
    return;
  }
  if (u.mode === 'sit') {
    R.put(b, x, y - .05, z, sea + .25 * sin(t * .2 + b), -.12);
    R.body(b + 1, x - .25 * sin(sea), y + .06 - HIP, z - .25 * cos(sea), sea + .25 * sin(t * .2 + b), .08, 0);
    R.limb(b + 2, .2, SHOULDER, 0, -.5, .1);
    R.limb(b + 3, -.2, SHOULDER, 0, -.5, -.1);
    R.limb(b + 4, .12, HIP, 0, -.5, .5); // the legs hang into the water on both sides
    R.limb(b + 5, -.12, HIP, 0, -.5, -.5);
    return;
  }
  // lying: the arms pull one after the other
  const way = u.mode === 'paddle' ? land : sea;
  const pull = t * (u.mode === 'paddle' ? 7 : 4.5) + b;
  R.put(b, x, y, z, way, -.03);
  const lie = PI / 2 - .12;
  R.body(b + 1, x - .95 * sin(way), y + .17, z - .95 * cos(way), way, lie, 0);
  R.limb(b + 2, .2, SHOULDER, .03, -PI + pull % (2 * PI), .12);
  R.limb(b + 3, -.2, SHOULDER, .03, -PI + (pull + PI) % (2 * PI), -.12);
  R.limb(b + 4, .08, HIP, 0, .04, .03);
  R.limb(b + 5, -.08, HIP, 0, .04, -.03);
}

/** Phase of the shore at a place now: shift from waves.js, seconds of the clock of the shader */
export const beatNow = (shift, seconds) => seconds * BEAT + shift;
