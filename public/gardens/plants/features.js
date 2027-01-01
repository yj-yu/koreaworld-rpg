// Built gardens: ponds, a court in the Korean manner, parterres with clipped box, a pergola, rows of jars and benches of bonsai.
// ESTIMATED: all forms. The Korean court has what such gardens share: a square pond with a round island (the sky and the earth), a pine and plum trees.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARKWOOD, PLANK, STONE } from '../../retreats/wood.js';
import { BED } from '../places.js';
import { herb, shrub, tree } from './forms.js';
import { PLANTS } from './species.js';

const { cos, PI, sin } = Math;
const TURN = PI * 2;
const [HU, HV] = BED;
const WATER = [.16, .23, .22];
const ICE = [.74, .8, .83];
const DRY = [.46, .36, .22];

/** Leaves, flowers or dry stalks on a sheet of water at height y */
function floating(h, id, look, spots, y) {
  const p = PLANTS[id];
  const tall = p.high > .3;
  for (const [i, [u, v]] of spots.entries()) {
    const seed = h.seed % 7919 + i * 17;
    if (look.leaf === 'bare') { // broken stalks of the lotus stand in the ice; water lilies sink
      if (tall) for (let k = 0; k < 2; k++) h.far.bar([u + k * .2, y, v], [u + k * .2 + .2 * sin(seed + k), y + .3 + .25 * hash(seed, k, 81), v + .15 * cos(seed)], .012, .008, 3, DRY);
      continue;
    }
    const lift = tall ? p.high * (.5 + .4 * hash(seed, 1, 81)) : .02;
    const r = (tall ? .32 : .2) * (look.leaf === 'new' ? .6 : 1);
    const ring = k => [u + sin(k / 6 * TURN + seed) * r, y + lift + (tall ? .06 : 0), v + cos(k / 6 * TURN + seed) * r];
    for (let k = 0; k < 6; k++) h.far.tri([u, y + lift, v], ring(k), ring(k + 1), tint(p.leaf, .88 + .2 * hash(seed, k, 82)));
    if (tall) h.near.bar([u, y - .05, v], [u, y + lift, v], .012, .012, 3, tint(p.leaf, .8));
    if (look.open && i % (5 - look.open) === 0) {
      const c = p.tint[seed % p.tint.length];
      const top = y + lift + (tall ? .28 : .1);
      h.far.bar([u + .12, top - .12, v + .1], [u + .12, top, v + .1], .03, .11, 6, c);
      h.near.rock(u + .12, top - .02, v + .1, .035, .04, .035, [.93, .8, .3], { sides: 5, rows: 1, sunk: .2 });
    }
  }
}

/** Natural pond: a sheet of water in a rim of stones, plants of the water on it and of the bank round it */
export function* pond(h, out, plants, looks, { ice }) {
  const n = 20;
  // the sheet lies a hand under the lowest rim it can have and never below the ground
  const y = .06;
  const rim = i => { const a = i / n * TURN; const k = 1 + .07 * sin(a * 3 + h.seed % 6); return [cos(a) * HU * k, y, sin(a) * HV * k]; };
  h.far.mark(1).skin(ice ? null : 'water');
  for (let i = 0; i < n; i++) h.far.tri([0, y, 0], rim(i + 1), rim(i), ice ? ICE : WATER);
  h.far.skin().mark();
  yield;
  for (let i = 0; i < n; i++) {
    const [u, , v] = rim(i + .5);
    const size = .55 + .2 * hash(h.seed, i, 83);
    const foot = h.ground(u, v);
    h.far.rock(u * 1.03, foot, v * 1.03, size, .32 + (y - foot) * .7, .4, tint(STONE, .78 + .3 * hash(h.seed, i, 84)), { seed: i + h.seed % 97, rough: .3, sunk: .25, sides: 5, rows: 1 });
  }
  yield;
  const spots = [];
  for (let i = 0; i < 44; i++) {
    const [a, r] = [i * 2.4, Math.sqrt((i + .5) / 44) * .86];
    if (a % 1.7 > .35) spots.push([cos(a) * r * HU, sin(a) * r * HV]);
  }
  const wet = plants.filter(id => PLANTS[id].form === 'water');
  wet.forEach((id, k) => floating(h, id, looks[plants.indexOf(id)], spots.filter((_, i) => i % wet.length === k), y));
  yield;
  for (const [k, id] of plants.entries()) {
    if (PLANTS[id].form === 'water') continue;
    for (let i = 0; i < 9; i++) {
      const [u, , v] = rim(i * .8 + k * 9 + 1);
      herb(h.far, h.near, u * 1.12, h.ground(u * 1.12, v * 1.12), v * 1.12, PLANTS[id], looks[k], i * 7 + k);
    }
    yield;
  }
  h.solid(0, 0, HV * .8, y + 1);
  for (const e of [-1, 1]) h.solid(e * HU * .6, 0, HV * .55, y + 1);
}

/** Square pond with a round island and a pine, plums beside it, a low wall with a roof of tiles behind */
export function* court(h, out, [pine, plum, lotus], looks, { ice, winter }) {
  const [a, b, y] = [3, 2.2, .1];
  h.far.mark(1).skin(ice ? null : 'water').quad([-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b], ice ? ICE : WATER).skin().mark();
  for (const [u, v, w, d] of [[0, b + .2, 2 * a + .8, .4], [0, -b - .2, 2 * a + .8, .4], [a + .2, 0, .4, 2 * b], [-a - .2, 0, .4, 2 * b]]) {
    const foot = h.ground(u, v) - .2;
    h.far.box(u, foot, v, w, y + .22 - foot, d, STONE);
  }
  h.far.bar([0, y - .1, 0], [0, y + .3, 0], 1, .85, 10, tint(STONE, .9)).rock(0, y + .28, 0, .85, .2, .85, [.36, .42, .22], { sides: 10, rows: 1, sunk: .4, rough: .1, smooth: true });
  const [x, z] = h.point(0, 0);
  out.crown(PLANTS[pine].pool, x, h.y + y + .3, z, 4.4, .9, h.seed % 6, .1, .05);
  yield;
  const spots = [];
  for (let i = 0; i < 16; i++) spots.push([(i % 8 - 3.5) * .78, (i < 8 ? -1 : 1) * (1.25 + .5 * hash(h.seed, i, 85))]);
  floating(h, lotus, looks[2], spots, y);
  yield;
  for (const e of [-1, 1]) {
    tree(h.far, h.near, e * 5, h.ground(e * 5, .8), .8, PLANTS[plum], looks[1], h.seed % 991 + e, { wrap: winter });
    h.solid(e * 5, .8, .15, 2);
  }
  yield;
  const v = -HV + .2;
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 2;
    const g = h.ground(u, v);
    h.far.box(u, g - .3, v, 2, 1.5, .34, [.86, .82, .72]);
    h.far.quad([u - 1, g + 1.2, v + .42], [u + 1, g + 1.2, v + .42], [u + 1, g + 1.5, v], [u - 1, g + 1.5, v], [.27, .28, .3]);
    h.far.quad([u + 1, g + 1.2, v - .42], [u - 1, g + 1.2, v - .42], [u - 1, g + 1.5, v], [u + 1, g + 1.5, v], [.24, .25, .27]);
    h.solid(u, v, .9, g + 1.5);
  }
  h.solid(0, 0, b, 1);
  for (const e of [-1, 1]) h.solid(e * 1.6, 0, 1.6, 1);
}

/** Four squares of clipped box with a ball at each corner, flowers inside, a round basin in the middle */
export function* parterre(h, out, [, flower], [, look]) {
  const box = PLANTS.box.leaf;
  const p = PLANTS[flower];
  for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [cu, cv, w, d] = [e * 2.6, f * 1.95, 3.2, 2.3];
    for (const [u, v, l, t] of [[cu, cv - d / 2, w, .35], [cu, cv + d / 2, w, .35], [cu - w / 2, cv, .35, d], [cu + w / 2, cv, .35, d]]) {
      h.far.box(u, h.ground(u, v) - .1, v, l, .55, t, tint(box, .95 + .1 * hash(h.seed, u * 10, v * 10)));
    }
    const [bu, bv] = [cu + e * w / 2, cv + f * d / 2];
    h.far.rock(bu, h.ground(bu, bv) + .4, bv, .42, .42, .42, tint(box, 1.08), { rough: .04, sides: 7, rows: 2, smooth: true });
    yield;
    for (let i = 0; i < 10; i++) {
      const [u, v] = [cu + (i % 5 - 2) * .56, cv + (i < 5 ? -.45 : .45)];
      const seed = e * 31 + f * 7 + 60;
      if (p.form === 'herb') herb(h.far, h.near, u, h.ground(u, v), v, p, look, seed);
      else if (i % 3 === 0) shrub(h.far, h.near, u, h.ground(u, v), v, { ...p, high: .6 }, look, seed + i);
    }
    yield;
  }
  const g = h.ground(0, 0);
  h.far.bar([0, g - .2, 0], [0, g + .45, 0], .75, .8, 10, STONE);
  h.far.mark(1).skin('water').bar([0, g + .44, 0], [0, g + .455, 0], .66, .66, 10, WATER, 1).skin().mark();
  h.solid(0, 0, .8, g + .6);
}

export function* pergola(h, out, [id], [look]) {
  const p = PLANTS[id];
  const top = Math.max(h.ground(-3, 0), h.ground(3, 0), h.ground(0, 0)) + p.high;
  for (const u of [-3.6, -1.2, 1.2, 3.6]) for (const v of [-1.4, 1.4]) {
    const g = h.ground(u, v);
    h.far.box(u, g - .3, v, .18, top - g + .3, .18, DARKWOOD);
    h.solid(u, v, .16, g + 2.4);
    if (look.leaf !== 'bare') shrub(h.far, h.near, u, g + .6, v, { ...p, high: 1.5 }, look, h.seed % 991 + u * 10 + v);
    else h.far.bar([u + .14, g, v], [u + .1, top, v], .035, .025, 4, [.44, .37, .29]);
  }
  yield;
  for (const v of [-1.4, 1.4]) h.far.box(0, top, v, 8, .14, .12, DARKWOOD, { bottom: true });
  for (let i = 0; i < 9; i++) h.far.box(-3.8 + i * .95, top + .14, 0, .08, .12, 3.5, PLANK, { bottom: true });
  yield;
  for (let i = 0; i < 10 && look.leaf !== 'bare'; i++) {
    const [u, v] = [-3.4 + (i % 5) * 1.7, i < 5 ? -.7 : .7];
    shrub(h.far, h.near, u, top + .1, v, { ...p, high: .9 }, look, h.seed % 991 + i);
    if (look.open) for (let k = 0; k < 3; k++) h.near.bar([u + k * .3, top, v], [u + k * .3, top - .4, v], .07, .015, 4, p.tint[0]);
  }
}

/** Onggi, the brown jars for soy sauce, by size, with asters between them */
export function* jars(h, out, plants, looks) {
  for (let i = 0; i < 24; i++) {
    const [u, v] = [(i % 8 - 3.5) * 1.3, (Math.floor(i / 8) - 1) * 1.7];
    const size = [1, .78, .6][Math.floor(i / 8)] * (.85 + .3 * hash(h.seed, i, 86));
    const g = h.ground(u, v);
    const c = mix([.3, .17, .1], [.42, .25, .14], hash(h.seed, i, 87));
    h.far.bar([u, g, v], [u, g + .5 * size, v], .24 * size, .4 * size, 6, c).bar([u, g + .5 * size, v], [u, g + .88 * size, v], .4 * size, .27 * size, 6, tint(c, 1.08));
    h.far.bar([u, g + .88 * size, v], [u, g + size, v], .31 * size, .06 * size, 6, tint(c, .85));
    if (i % 8 === 7) yield;
    if (i % 2) herb(h.far, h.near, u + .62, h.ground(u + .62, v + .5), v + .5, PLANTS[plants[i % 4 === 1 ? 0 : 1]], looks[i % 4 === 1 ? 0 : 1], h.seed % 991 + i);
    if (i % 4 === 1) h.solid(u, v, .5, g + .8);
  }
}

/** Bonsai: small bent pines in flat pots on three benches */
export function* benches(h) {
  for (let j = 0; j < 3; j++) {
    const v = (j - 1) * 2.2;
    const g = Math.max(h.ground(-3, v), h.ground(3, v)) + .75;
    h.far.box(0, g, v, 7.4, .08, .6, PLANK, { bottom: true });
    for (const u of [-3.3, 0, 3.3]) { h.far.box(u, h.ground(u, v) - .2, v, .14, g - h.ground(u, v) + .2, .5, DARKWOOD); h.solid(u, v, .5, g); }
    for (let i = 0; i < 5; i++) {
      const [u, seed] = [(i - 2) * 1.45, h.seed % 991 + j * 5 + i];
      const lean = (hash(seed, 1, 88) - .5) * .5;
      h.far.box(u, g + .08, v, .5, .13, .34, tint([.36, .24, .18], .8 + .5 * hash(seed, 2, 88)), { taper: 1.12 });
      h.far.bar([u, g + .2, v], [u + lean * .5, g + .45, v], .04, .03, 4, [.36, .27, .2]).bar([u + lean * .5, g + .44, v], [u + lean * .2, g + .72, v], .03, .015, 4, [.36, .27, .2]);
      for (const [x, y, r] of [[lean, .5, .2], [-lean * .6, .62, .16], [lean * .2, .8, .14]]) h.far.rock(u + x, g + y, v, r, r * .4, r * .8, [.18, .32, .17], { seed, rough: .2, sides: 5, rows: 1, smooth: true });
    }
    yield;
  }
}
