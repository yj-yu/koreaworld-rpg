// What stands in the pens for the animals to do: bathing pools, ledges, logs, climbing frames, ropes, racks and heaps of hay. ESTIMATED: all forms.
// Every maker gets { far, near } with the origin on the ground at the middle of the thing, ground(u, v): height there over the origin, r: a row of random numbers.
import { hash, tint } from '../nature/kit.js';
import { BARK, CONCRETE, GREY_STEEL, HAY, OLD_TIMBER, REED, ROPE, STONE, STRAW, TIMBER, WATER } from './colours.js';
import { local } from './format.js';

const { cos, PI, sin } = Math;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI, i));

function pool({ far, near, ground, r, size }) {
  const edge = ring(12, (t, i) => { const q = size * (1.75 + .35 * r(i)); return [q * cos(t), q * .8 * sin(t)]; });
  const top = Math.max(...edge.map(p => ground(...p))) + .06;
  far.mark(1).slab(edge, Math.min(...edge.map(p => ground(...p))) - .3, top, tint(CONCRETE, .8), { top: WATER }).mark();
  edge.forEach(([x, z], i) => {
    if (i % 2) near.rock(x * 1.06, top - .05, z * 1.06, .34 + .2 * r(i + 20), .24, .3, STONE, { seed: i + 1, sides: 5, rows: 2, sunk: .3 });
  });
  return [];
}

function ledge({ far, near, ground, r }) {
  far.rock(-.35, ground(-.35, 0), 0, 1.15, .75, .9, STONE, { seed: 3 + 90 * r(1), sides: 7, rows: 2, rough: .22, top: tint(STONE, 1.12) });
  far.rock(.75, ground(.75, .3), .3, .7, .45, .6, tint(STONE, .92), { seed: 5 + 90 * r(2), sides: 6, rows: 2, rough: .22 });
  near.rock(.2, ground(.2, -.9), -.9, .3, .2, .28, tint(STONE, .85), { seed: 9, sides: 5, rows: 2 });
  return [[-.35, 0, .9, .6]];
}

function log({ far, near, ground }) {
  const [a, b] = [ground(-1.2, 0), ground(1.2, .2)];
  far.bar([-1.2, a + .2, 0], [1.2, b + .17, .2], .22, .17, 7, BARK, 2);
  near.bar([.3, (a + b) / 2 + .25, .1], [.75, (a + b) / 2 + .75, -.25], .07, .04, 5, BARK, 1);
  return [[-.6, 0, .3, .4], [.6, .1, .3, .4]];
}

/** Trunks that carry two platforms at different heights */
function frame({ far, near, ground, r }) {
  const feet = [[-1.3, -.8], [-1.3, .8], [.1, -.8], [.1, .8], [1.4, -.7], [1.4, .7]];
  const tops = [2.1, 2.1, 2.1, 2.1, 1.1, 1.1];
  feet.forEach(([u, v], i) => far.bar([u, ground(u, v) - .3, v], [u, tops[i], v], .1, .08, 5, BARK, 1));
  far.box(-.6, 1.9, 0, 1.8, .1, 1.9, TIMBER, { bottom: true });
  far.box(1.05, 1, 0, 1.1, .1, 1.7, TIMBER, { bottom: true });
  far.bar([1.9, ground(1.9, 0) - .1, .2], [1.45, 1.05, .1], .1, .08, 5, BARK);
  for (let i = 1; i < 6; i++) near.box(-.6 - .9 + i * .3, 2, 0, .035, .012, 1.9, tint(TIMBER, .6));
  near.bar([-.2, 2.1, .9], [-.2, 1.2 + .2 * r(3), .95], .025, .025, 4, ROPE).bar([-.2, 1.2, .95], [-.2, .95, .95], .13, .13, 6, ROPE, 2);
  return feet.map(([u, v]) => [u, v, .12, 1.9]);
}

/** Two poles with cross bars, ropes and a tyre between them */
function ropes({ far, near, ground }) {
  const feet = [[-1.7, 0], [1.7, .2], [.1, -1.3]];
  feet.forEach(([u, v]) => far.bar([u, ground(u, v) - .3, v], [u, 3, v], .1, .07, 5, BARK, 1));
  far.bar([-1.7, 2.8, 0], [1.7, 2.6, .2], .05, .05, 4, OLD_TIMBER).bar([-1.7, 1.7, 0], [.1, 2.3, -1.3], .05, .05, 4, OLD_TIMBER);
  far.bar([1.7, 1.5, .2], [.1, 2.7, -1.3], .05, .05, 4, OLD_TIMBER);
  for (const u of [-.8, .6]) near.bar([u, 2.7, .1], [u, 1, .1], .03, .03, 4, ROPE);
  ring(8, t => t).forEach((t, i, all) => {
    const p = s => [.6 + .3 * cos(s), .7 + .3 * sin(s), .1];
    near.bar(p(t), p(all[(i + 1) % 8]), .08, .08, 4, [.12, .12, .13]);
  });
  return feet.map(([u, v]) => [u, v, .12, 3]);
}

function rack({ far, near, ground }) {
  const y = ground(0, 0);
  for (const u of [-.8, .8]) far.box(u, y - .3, 0, .1, 1.5, .5, GREY_STEEL);
  far.box(0, y + .62, 0, 1.6, .42, .5, HAY, { taper: 1.12 });
  far.box(0, y + .3, 0, 1.7, .08, .8, GREY_STEEL, { bottom: true });
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) near.bar([i * .22, y + .36, s * .24], [i * .22, y + 1.12, s * .36], .028, .028, 3, GREY_STEEL);
  return [[-.4, 0, .4, 1.1], [.4, 0, .4, 1.1]];
}

/** The feeder of giraffes, on a pole as high as their heads */
function tall({ far, near, ground }) {
  far.bar([0, ground(0, 0) - .3, 0], [0, 4, 0], .1, .09, 6, GREY_STEEL, 1);
  far.bar([0, 3.2, 0], [0, 4, 0], .28, .46, 7, HAY, 1);
  ring(7, t => near.bar([.3 * cos(t), 3.15, .3 * sin(t)], [.52 * cos(t), 4.1, .52 * sin(t)], .028, .028, 3, GREY_STEEL));
  return [[0, 0, .15, 4]];
}

function bales({ far, near, ground }) {
  far.bar([-.65, ground(0, 0) + .5, 0], [.55, ground(0, 0) + .5, .1], .55, .55, 9, STRAW, 2);
  near.rock(.85, ground(.85, .4), .45, .5, .22, .5, tint(HAY, 1.05), { seed: 4, sides: 6, rows: 2, rough: .3 });
  return [[-.05, 0, .6, 1]];
}

/** Dead tree for birds to sit on */
function perch({ far, near, ground, r }) {
  const y = ground(0, 0);
  far.bar([0, y - .3, 0], [.1, y + 1.7, 0], .13, .08, 6, BARK).bar([.1, y + 1.6, 0], [.75, y + 2.3, .3], .06, .03, 4, BARK).bar([.05, y + 1.2, 0], [-.7, y + 1.9, -.2], .06, .03, 4, BARK);
  near.bar([.08, y + 1.65, 0], [-.1, y + 2.6, .35 * r(2)], .05, .02, 4, BARK).bar([.4, y + 1.95, .15], [.5, y + 2.6, -.1], .03, .015, 3, BARK);
  return [[0, 0, .16, 1.7]];
}

function reeds({ far, near, ground, r }) {
  for (let i = 0; i < 26; i++) {
    const [a, q] = [r(i) * 2 * PI, .95 * Math.sqrt(r(i + 40))];
    const [u, v] = [q * cos(a), q * sin(a)];
    (i < 9 ? far : near).mark(0, 0, 1.4).blade(u, ground(u, v) - .03, v, .9 + .5 * r(i + 80), .1, r(i + 120) * 2 * PI, .25, tint(REED, .8 + .4 * r(i + 160)));
  }
  far.mark();
  near.mark();
  return [];
}

function trough({ far, near, ground }) {
  const y = ground(0, 0);
  far.box(0, y - .2, 0, 1.4, .6, .5, CONCRETE, { taper: 1.05 });
  near.box(0, y + .4, 0, 1.25, .012, .36, WATER);
  return [[-.35, 0, .3, .4], [.35, 0, .3, .4]];
}

const MAKERS = { pool, ledge, log, frame, ropes, rack, tall, bales, perch, reeds, trough };

export function* buildThing(site, env, out) {
  const y = env.H(site.x, site.z);
  if (!env.free(site.x, site.z, .8)) return;
  const world = local(site);
  const ground = (u, v) => env.H(...world(u, v)) - y;
  if ([[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3]].some(p => Math.abs(ground(...p)) > .8)) return;
  const [far, near] = [out.far, out.near].map(S => S.at(site.x, y, site.z, site.yaw));
  const solids = MAKERS[site.t]({ far, near, ground, size: site.a, r: i => hash(site.seed, i, 52) });
  yield;
  for (const [u, v, r, h] of solids) out.solid(...world(u, v), r, y + h);
}
