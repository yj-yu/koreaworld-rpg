// Visitors on a bridge: they walk over it, stop at the rail to look, and turn back at the ends. One mesh with five bones for each (visit/rig.js): one draw
// call, only while the player is near. How many there are is an estimate by season, weekday and hour.
import { shapes, puppet } from '../visit/rig.js';
import { onLine } from './fit.js';

const { PI, abs, max, min, round, sin } = Math;
const BONES = 5, HIP = .84, MOST = 8;
const COAT = [0x23262d, 0x7a1f24, 0x1d2b45, 0xc8bda6, 0x3d4a35, 0x8c6b4a, 0x31475f, 0xb5622a], SHIRT = [0xe8e4da, 0x5f86ad, 0xc9544c, 0x88a07a, 0xe0b85c, 0x9a7fb0, 0x3f6d6a, 0xf0d9d0];
const LEGS = [0x20222a, 0x2b3a52, 0x4b4a48, 0x5a4f43], SKIN = 0xc99474, HAIR = 0x17130f;

/** People on `len` metres of deck: `day` as in visit/east/when.js */
export function crowdOf(len, day, open) {
  if (!open) return 0;
  const free = day.dow === 0 || day.dow === 6 ? 1 : .5, season = [4, 5, 10, 11].includes(day.m) ? 1 : day.m === 12 || day.m < 3 ? .45 : .75;
  return min(MOST, round(free * season * max(.25, 1 - abs(day.h - 14) / 7) * (2 + len / 45)));
}

function figure(T, b, i, winter) {
  const top = (winter ? COAT : SHIRT)[i % 8], legs = LEGS[(i * 3) % 4], w = winter ? 1.12 : 1;
  T.skin(b, [[0, .82, 0, .18 * w, .13 * w, top], [0, 1.1, 0, .18 * w, .13 * w, top], [0, 1.36, -.01, .2 * w, .125 * w, top], [0, 1.46, -.01, .075, .07, top]], 7);
  T.skin(b, [[0, 1.43, 0, .055, .055, SKIN], [0, 1.55, .015, .07, .085, SKIN], [0, 1.65, .01, .078, .092, SKIN], [0, 1.74, 0, .05, .06, HAIR]], 6);
  T.skin(b, [[0, i % 2 ? 1.44 : 1.57, -.035, .08, .08, HAIR], [0, 1.69, -.02, .09, .098, HAIR], [0, 1.78, -.01, .03, .03, HAIR]], 6);
  if (i % 3 === 0) T.box(b, 0x33404a, 0, 1.16, -.2, .28, .4, .15); // a day pack
  for (const s of [-1, 1]) {
    const arm = b + (s > 0 ? 1 : 2), leg = b + (s > 0 ? 3 : 4);
    T.skin(arm, [[s * .02, 0, 0, .055 * w, .055 * w, top], [s * .03, -.3, .01, .047 * w, .047 * w, top], [s * .02, -.55, .05, .036, .036, SKIN]], 4, false);
    T.skin(leg, [[0, 0, 0, .08, .088, legs], [0, -.42, .01, .058, .064, legs], [0, -.78, 0, .05, .055, legs]], 5).box(leg, 0x1c1b1b, 0, -.8, .045, .085, .08, .24);
  }
}

export function createWalkers(THREE, plan, winter) {
  const { b, line, deck, half, swing } = plan, T = shapes(THREE), y0 = deck(0), hw = b.w / 2 - .32;
  for (let i = 0; i < MOST; i++) figure(T, i * BONES, i, winter);
  const R = puppet(THREE, T, MOST * BONES, { name: 'skywalk-visitors', x: line.x, y: y0, z: line.z, reach: half + 5 });
  const list = Array.from({ length: MOST }, (_, i) => ({ t: (((i * .618) % 1) * 2 - 1) * half * .92, way: i % 2 ? 1 : -1, pace: .85 + (i * .37 % 1) * .45, side: (i % 2 ? 1 : -1) * hw, stop: 0, next: 6 + i * 3.7, turn: 0, gait: i }));
  R.mesh.castShadow = false;
  for (let i = 0; i < MOST; i++) R.hide(i * BONES, BONES);
  return {
    mesh: R.mesh, list,
    step(dt, count, motion) {
      list.forEach((p, i) => {
        const n = i * BONES;
        if (i >= count) { if (p.on) R.hide(n, BONES); p.on = false; return; }
        p.on = true;
        if (p.stop > 0) { p.stop -= dt; if (p.stop <= 0) p.next = 9 + (i * 5 + p.gait) % 17; } else if ((p.next -= dt) < 0) p.stop = 4 + (i * 3) % 7;
        const walking = p.stop <= 0;
        if (walking) {
          p.t += p.way * p.pace * dt; p.gait += p.pace * dt * 4.4;
          if (abs(p.t) > half * .97) { p.t = half * .97 * p.way; p.way = -p.way; p.side = -p.side; }
        }
        // standing people turn to the rail on their side
        p.turn += ((walking ? 0 : 1) - p.turn) * min(1, dt * 3);
        const ahead = line.yaw + (p.way > 0 ? 0 : PI), rail = line.yaw + (p.side > 0 ? PI / 2 : -PI / 2), swingAt = swing(p.t);
        const delta = Math.atan2(sin(rail - ahead), Math.cos(rail - ahead)), stride = walking ? sin(p.gait) * .5 : 0;
        const [x, z] = onLine(line, p.t, p.side + motion.drift(swingAt));
        R.body(n, x - line.x, deck(p.t) - y0 + motion.lift(p.t, swingAt) - abs(stride) * .05, z - line.z, ahead + delta * p.turn, .03 * p.turn);
        for (const s of [-1, 1]) {
          R.limb(n + (s > 0 ? 1 : 2), s * .2, 1.38, 0, -s * stride * .75 - p.turn * .95, s * .06);
          R.limb(n + (s > 0 ? 3 : 4), s * .085, HIP, 0, s * stride);
        }
      });
      R.flush();
    },
    dispose() { R.mesh.removeFromParent(); R.mesh.geometry.dispose(); R.mat.dispose(); R.free(); },
  };
}
