// A check dam (sabang dam) in a gully above a village: it holds back stones and mud of the summer storms. A wall across the gully, faced with stone, with a notch
// for the water in the middle and an apron of boulders below.
// ESTIMATED: which gullies have one, the wall 3 m high over the bed with a notch of 4 m by 0.8 m and a crest of 1.2 m, the colour and pattern of the stones.
import { hash, mix, tint } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { frame } from './frame.js';
import { FOREST, forestRound, nextVillage, trySpots } from './ground.js';
import { rains } from './seasons.js';

const CONCRETE = [.62, .61, .57];
const FACE = [[.5, .49, .46], [.57, .55, .5], [.45, .45, .44], [.54, .5, .44]];
const WATER = [.62, .7, .72];
export const HIGH = 3;
const REACH = 16.5; // metres from the middle to where the wall has to meet the slope
const STEP = 1.5;
const NOTCH = 2.25; // half its width
const DEEP = .8;
const CREST = .6;  // half

/** Depth of a gully that runs down along yaw: how far the lower of its two sides stands above the bed at a distance of r metres */
export function gully(env, x, z, yaw, r = 13) {
  const a = env.H(x + r * Math.cos(yaw), z - r * Math.sin(yaw));
  const b = env.H(x - r * Math.cos(yaw), z + r * Math.sin(yaw));
  return Math.min(a, b) - env.H(x, z);
}

export const dams = createGrid({
  cell: 340,
  pick(i, j, env) {
    if (hash(i, j, 901) > .5) return null;
    return trySpots(i, j, 340, 902, 10, env, (x, z, { rise, yaw }) => {
      if (rise < .08 || rise > .45 || gully(env, x, z, yaw) < HIGH + .2) return null;
      if (env.cover(x, z) !== FOREST && forestRound(env, x, z, 40) < 3) return null;
      return nextVillage(env, x, z, 1200) ? { yaw, r: REACH + 2 } : null;
    });
  },
});

/** Where the wall ends: metres to the left and right at which the ground reaches the crest, or null */
export function wings(ground, crest) {
  const end = side => {
    for (let u = STEP; u <= REACH; u += STEP) if (ground(side * u) >= crest) return side * u;
    return null;
  };
  const ends = [end(-1), end(1)];
  return ends.includes(null) ? null : ends;
}

export function* build(site, env, out) {
  const f = frame(site, env);
  if (!f.free(0, 0, 3) || !f.free(-6, 0, 2) || !f.free(6, 0, 2)) return;
  const bed = f.ground(0, 0);
  const crest = bed + HIGH;
  const ends = wings(u => f.ground(u, 0), crest);
  if (!ends) return;
  const { far, near } = out;
  const cuts = [-NOTCH, NOTCH];
  for (let u = ends[0]; u <= ends[1]; u += STEP) if (Math.abs(Math.abs(u) - NOTCH) > .4) cuts.push(u);
  cuts.sort((a, b) => a - b);
  f.zero(far);
  for (let k = 0; k + 1 < cuts.length; k++) {
    const [a, b] = [cuts[k], cuts[k + 1]];
    const inside = a >= -NOTCH && b <= NOTCH;
    const top = crest - (inside ? DEEP : 0);
    // the lower face leans back, the upper one is steep
    const front = (u, t) => {
      const foot = Math.min(f.ground(u, 1.4) - .3, top);
      const y = foot + (top - foot) * t;
      return [u, y, CREST + (top - y) * .25];
    };
    const courses = 3;
    for (let q = 0; q < courses; q++) {
      const [s, t] = [q / courses, (q + 1) / courses];
      far.quad(front(a, s), front(b, s), front(b, t), front(a, t), FACE[Math.floor(hash(k, q, 903) * FACE.length)]);
    }
    const back = u => Math.min(f.ground(u, -CREST) - .3, top);
    far.quad([b, back(b), -CREST], [a, back(a), -CREST], [a, top, -CREST], [b, top, -CREST], CONCRETE);
    far.quad([a, top, CREST], [b, top, CREST], [b, top, -CREST], [a, top, -CREST], tint(CONCRETE, 1.06));
    f.solid(out, (a + b) / 2, 0, .75, top - f.ground((a + b) / 2, 0));
    if (k % 4 === 3) yield;
  }
  // cheeks of the notch
  for (const e of [-1, 1]) {
    const P = [[e * NOTCH, crest - DEEP, CREST + DEEP * .25], [e * NOTCH, crest - DEEP, -CREST], [e * NOTCH, crest, -CREST], [e * NOTCH, crest, CREST]];
    far.quad(...(e < 0 ? P : P.reverse()), CONCRETE);
  }
  yield;
  // stones of the face, drain holes
  f.zero(near);
  for (let n = 0; n < 46; n++) {
    const u = ends[0] + (ends[1] - ends[0]) * hash(site.seed, n, 904);
    const top = crest - (Math.abs(u) < NOTCH + .3 ? DEEP + .3 : .3);
    const low = f.ground(u, 1.4) + .1;
    if (top - low < .2) continue;
    const y = low + (top - low) * hash(site.seed, n, 905);
    const s = .45 + .35 * hash(site.seed, n, 906);
    near.box(u, y - .15, CREST + (crest - y) * .25 - .02, s, .3, .22, tint(FACE[n % 4], 1.1), { taper: .85, bottom: true });
  }
  const water = rains(env.day);
  for (const u of [-1.4, 0, 1.4]) near.bar([u, bed + 1.1, CREST + .3], [u, bed + 1.1, CREST + (HIGH - 1.1) * .25 + .06], .13, .13, 6, [.12, .12, .12], 1);
  if (water) {
    const lip = crest - DEEP + .04;
    const foot = f.ground(0, 2.2) + .05;
    const w = 1.3;
    far.quad([-w, lip, CREST + .24], [w, lip, CREST + .24], [w, lip, -CREST], [-w, lip, -CREST], WATER);
    far.quad([-w * .9, foot, 1.75], [w * .9, foot, 1.75], [w, lip, CREST + .24], [-w, lip, CREST + .24], WATER);
  }
  yield;
  // the apron
  for (let n = 0; n < 9; n++) {
    const u = (n % 3 - 1) * 1.7 + .6 * (hash(site.seed, n, 907) - .5);
    const v = 2.6 + Math.floor(n / 3) * 1.3 + .5 * hash(site.seed, n, 908);
    const s = .45 + .3 * hash(site.seed, n, 909);
    f.put(near, u, v).rock(0, -.12, 0, s, s * .7, s * .9, mix(FACE[n % 4], WATER, water ? .12 : 0), { seed: n + 2, sides: 6, rows: 2, sunk: .3 });
  }
  const side = ends[1] - .8;
  const [x, z] = f.world(Math.min(side, 5), CREST + .14);
  if (side > NOTCH + 1.2) out.text('사방댐', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .55, crest - .42, .28, [.2, .2, .2]);
}
