// Boards on a dam: the staff gauge at the water, the warning at both ends of the crest, the ring buoy, the stone with the name.
//   MEASURED: the name, where the map has one for the dam or its lake. ESTIMATED: the words of the warning, which are those that stand at most reservoirs (수심이 깊어 위험, 수영 금지),
//   places and sizes. The gauge has a mark every 10 cm and a longer one every half metre.
import { mix, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, ORANGE, RED, STEEL, WHITE } from './colours.js';
import { footOf } from './ground.js';

const INK = [.1, .11, .12];

export function* gauge(part, env, out) {
  const { f, fit, y } = footOf(part, env, -1);
  const { far, near } = out;
  f.zero(far);
  f.zero(near);
  const low = Math.max(y(0) - .2, fit.water - .9);
  const high = 2.4;
  far.box(0, low - .3, .1, .36, high + .3, .1, tint(CONCRETE, 1.05));
  // read from the lake and from the crest beside it
  for (const e of [-1, 1]) {
    const v = .1 + e * .06;
    const plate = (u0, u1, y0, y1, colour, lift = 0) => {
      const P = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, h]) => [u, h, v + e * lift]);
      (lift ? near : far).quad(...(e > 0 ? P : P.reverse()), colour);
    };
    plate(-.15, .15, low, low + high, WHITE);
    for (let k = 1; k * .1 < high; k++) {
      const long = k % 5 ? .1 : .2;
      plate(-.15, -.15 + long, low + k * .1 - .025, low + k * .1 + .025, k % 10 < 5 ? INK : RED, .006);
    }
  }
  yield;
  const [nx, nz] = [Math.sin(part.yaw), Math.cos(part.yaw)];
  for (let m = 1; m < high; m++) {
    for (const e of [-1, 1]) {
      const [x, z] = f.world(.09 * e, .1 + e * .075);
      out.text(String(m), x, z, nx * e, nz * e, .04, low + m - .06, .12, INK, 'near');
    }
  }
}

export function* warning(part, env, out) {
  const { f, y } = footOf(part, env, -1);
  const { far, near } = out;
  const foot = y(0);
  f.zero(far);
  f.zero(near);
  for (const e of [-.5, .5]) far.bar([e, foot - .2, 0], [e, foot + 2, 0], .035, .035, 6, STEEL, 1);
  far.box(0, foot + 1.1, .05, 1.3, .9, .04, WHITE, { bottom: true });
  far.quad([-.65, foot + 1.72, .075], [.65, foot + 1.72, .075], [.65, foot + 2, .075], [-.65, foot + 2, .075], RED);
  const [nx, nz] = [Math.sin(part.yaw), Math.cos(part.yaw)];
  const [x, z] = f.world(0, .085);
  out.text('위험', x, z, nx, nz, .2, foot + 1.76, .2, WHITE, 'near');
  out.text('수심이 깊어 위험합니다', x, z, nx, nz, .56, foot + 1.48, .12, INK, 'near');
  out.text('수영 금지', x, z, nx, nz, .3, foot + 1.22, .16, RED, 'near');
  f.solid(out, 0, 0, .3, 2);
}

/** The orange box with a ring and a rope that anybody may take */
export function* buoy(part, env, out) {
  const { f, y } = footOf(part, env, -1);
  const { far, near } = out;
  const foot = y(0);
  f.zero(far);
  f.zero(near);
  far.bar([0, foot - .2, 0], [0, foot + 1.7, 0], .045, .045, 6, STEEL, 1);
  far.box(0, foot + .75, .1, .75, .85, .16, ORANGE, { bottom: true });
  const ring = 12;
  const at = (r, k) => [r * Math.cos(k / ring * 2 * Math.PI), foot + 1.17 + r * Math.sin(k / ring * 2 * Math.PI), .19];
  for (let k = 0; k < ring; k++) near.quad(at(.2, k), at(.33, k), at(.33, k + 1), at(.2, k + 1), k % 3 ? WHITE : RED);
  const [x, z] = f.world(0, .19);
  out.text('구명환', x, z, Math.sin(part.yaw), Math.cos(part.yaw), .16, foot + 1.64 - .1, .1, WHITE, 'near');
  f.solid(out, 0, 0, .3, 1.7);
  yield;
}

/** A boulder with the name cut into it, read from the crest road */
export function* name(part, env, out) {
  const { f, y } = footOf(part, env, 1);
  const { far, near } = out;
  const { name: words, look } = part.dam;
  const foot = y(0);
  const wide = Math.min(2.6, .7 + .3 * [...words].length);
  f.zero(far);
  f.zero(near);
  far.box(0, foot - .3, 0, wide + .5, .55, .8, tint(CONCRETE, 1.02));
  const tone = mix([.5, .49, .47], [.6, .57, .52], (look % 5) / 5);
  far.slab([[-wide / 2, -.2], [wide / 2 - .05, -.24], [wide / 2, .16], [-wide / 2 + .06, .2]], foot + .25, foot + 1.2, tone, { top: tint(tone, .9) });
  // it looks towards the crest
  const [x, z] = f.world(0, -.26);
  out.text(words, x, z, -Math.sin(part.yaw), -Math.cos(part.yaw), wide / 2 - .2, foot + .55, .34, DARK, 'near');
  f.solid(out, 0, 0, wide / 2, 1.2);
  yield;
}
