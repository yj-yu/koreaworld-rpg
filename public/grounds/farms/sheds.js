// The large buildings of a farmyard: cattle shed with open sides, pig and poultry houses, the shed for manure and that for machines.
//   Cattle: the standard designs of 2001 have boxes of 5 by 10 m for five cows, bays of 5 m (표준설계도 한우사, National Livestock Research Institute, page of Gunsan). An open
//     shed of the same source stands on posts of 3 m at its edge and 5 m in the middle; its north side is shut in winter with a curtain that is wound up.
//   Manure: a shed has walls and a clear height of 2.3 m (same source).
// ESTIMATED: slopes of the roofs, colours, fans, all sizes of pig and poultry houses. The rails of the cattle shed are where ../../countryside/animals/sheds.js puts its cows.
import { hash, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, STEEL, field, sideField } from '../../countryside/town/forms.js';
import { face } from '../../countryside/village/forms.js';
import { gableEnds } from '../../countryside/field/parts.js';
import { heap } from '../../countryside/works/parts.js';

const ROOFS = [[.38, .47, .53], [.53, .55, .54], [.35, .43, .37], [.5, .33, .28]];
const CLEAR = [.72, .76, .75]; // sheets that let the light in
const CURTAIN = [[.8, .82, .79], [.42, .55, .5]];
const PANEL = [[.8, .8, .76], [.72, .76, .76], [.82, .78, .68]];
export const RAILS = .42;      // of the width, as WALL in ../../countryside/animals/sheds.js

/** Two slopes over w (along v) by l (along u) with their undersides */
function roofOver(S, l, w, eaves, rise, over, colour, below, strips = null) {
  const [a, b] = [l / 2 + over, w / 2];
  const at = (u, t) => [u, eaves + rise * t, 0];
  const n = strips ? Math.max(1, Math.round(l / 10)) : 1;
  for (const e of [-1, 1]) {
    const q = (u, t) => [at(u, t)[0], at(u, t)[1], e * b * (1 - t)];
    for (let k = 0; k < n; k++) {
      const [u0, u1] = [-a + 2 * a * k / n, -a + 2 * a * (k + 1) / n];
      const m = strips ? u1 - 1.4 : u1;
      face(S, [q(u0, 0), q(m, 0), q(m, 1), q(u0, 1)], colour, [0, 1, 0]);
      if (strips) face(S, [q(m, 0), q(u1, 0), q(u1, 1), q(m, 1)], strips, [0, 1, 0]);
    }
    face(S, [q(-a, 0), q(a, 0), q(a, 1), q(-a, 1)].map(([x, y, z]) => [x, y - .12, z]), below, [0, -1, 0]);
    face(S, [q(-a, 0), q(a, 0), [a, eaves - .12, e * b], [-a, eaves - .12, e * b]], tint(colour, .85), [0, 0, e]);
  }
  for (const e of [-1, 1]) gableEnds2(S, e * a, eaves, rise, b, colour);
}
/** The narrow edge of a roof at its end */
function gableEnds2(S, u, eaves, rise, b, colour) {
  for (const e of [-1, 1]) face(S, [[u, eaves - .12, e * b], [u, eaves, e * b], [u, eaves + rise, 0], [u, eaves + rise - .12, 0]], tint(colour, .85), [Math.sign(u), 0, 0]);
}

export const isCold = day => day < 75 || day >= 320;

export function* cowshed(h, env) {
  const { far, near, look, seed, drop, long, wide } = h;
  const colour = ROOFS[look % 4];
  const v = wide * RAILS;
  const [eaves, rise] = [3.3, wide * .17];
  roofOver(far, long, wide, eaves, rise, .3, colour, tint(colour, .55), CLEAR);
  far.box(0, eaves + rise, 0, long * .92, .4, 1.4, tint(colour, .9), { bottom: true }); // the raised ridge
  yield;
  const bays = Math.max(2, Math.round(long / 5));
  for (let k = 0; k <= bays; k++) {
    const u = (k / bays - .5) * (long - .4);
    for (const e of [-1, 1]) (k % 2 ? near : far).bar([u, -drop, e * v], [u, eaves + .2, e * v], .09, .09, 4, STEEL);
    if (k % 2 === 0) far.bar([u, -drop, 0], [u, eaves + rise - .1, 0], .09, .09, 4, STEEL);
    if (k % 4 === 3) yield;
  }
  // a low wall at the ends and between; rails with room for the heads on both long sides
  for (const e of [-1, 1]) {
    for (const y of [.55, .95, 1.35]) far.bar([-long / 2 + .2, y, e * v], [long / 2 - .2, y, e * v], .035, .035, 3, STEEL);
    far.box(0, -drop, e * (v + .03), long - .4, drop + .35, .14, CONCRETE);
    far.box(e * (long / 2 - .25), -drop, 0, .16, drop + 1.3, 2 * v, CONCRETE);
  }
  // the curtain hangs down on the north side in winter; else it is a roll under the eaves
  const north = Math.cos(h.f.yaw) < 0 ? 1 : -1;
  const film = CURTAIN[look >> 2 & 1];
  for (const e of [-1, 1]) {
    if (isCold(env.day) && e === north) for (const s of [-1, 1]) face(far, [[-long / 2 + .3, 1.4, e * (v + .12)], [long / 2 - .3, 1.4, e * (v + .12)], [long / 2 - .3, eaves, e * (v + .12)], [-long / 2 + .3, eaves, e * (v + .12)]], film, [0, 0, s]);
    else far.bar([-long / 2 + .3, eaves - .1, e * (v + .16)], [long / 2 - .3, eaves - .1, e * (v + .16)], .13, .13, 5, film, 2);
  }
  yield;
  for (let k = 0; k < bays; k++) {
    const u = ((k + .5) / bays - .5) * (long - .4);
    if (k % 2 === 0) { // big slow fans over the bedding
      near.bar([u, eaves + .2, 0], [u, eaves + .42, 0], .16, .16, 6, DARK, 2);
      for (let q = 0; q < 3; q++) near.bar([u, eaves + .25, 0], [u + 1.1 * Math.sin(q * 2.1 + seed), eaves + .25, 1.1 * Math.cos(q * 2.1 + seed)], .05, .05, 3, [.7, .71, .7]);
    }
    for (const e of [-1, 1]) near.bar([u, .35, e * v], [u, 1.35, e * v], .03, .03, 3, STEEL);
    near.box(u, .02, v * .55, 3.6, .12, 2.2, tint([.42, .32, .2], .9 + .2 * hash(seed, k, 451)), { taper: .85 }); // sawdust
    if (k % 3 === 2) yield;
  }
  h.block(0, 0, long, 2 * v, eaves);
}

/** Closed house of insulated panels: w along v. fans: number of them in the end wall */
function* closed(h, { eaves, rise, fans, high, windows }) {
  const { far, near, look, drop, long, wide } = h;
  const wall = PANEL[look % 3];
  const colour = ROOFS[(look >> 2) % 4];
  const half = wide / 2 - .3;
  far.box(0, -drop, 0, long, drop + eaves, 2 * half, wall);
  for (const e of [-1, 1]) face(far, [[e * long / 2, eaves, -half], [e * long / 2, eaves, half], [e * long / 2, eaves + rise, 0]], wall, [e, 0, 0]);
  roofOver(far, long, wide, eaves, rise, .25, colour, tint(colour, .6));
  yield;
  const n = Math.max(2, Math.round(long / 9));
  for (let k = 0; k < n; k++) {
    const u = ((k + .5) / n - .5) * long;
    if (windows) far.bar([u, eaves + rise * .8, 0], [u, eaves + rise + .9, 0], .32, .32, 6, tint(PANEL[1], .9), 1); // chimneys that draw the air out
    for (const e of [-1, 1]) {
      const z = e * (half + .05);
      face(near, [[u - 1.3, 1.3, z], [u + 1.3, 1.3, z], [u + 1.3, 1.9, z], [u - 1.3, 1.9, z]], windows ? [.24, .29, .3] : tint(wall, .72), [0, 0, e]);
    }
  }
  yield;
  for (let k = 0; k < fans; k++) {
    const z = ((k + .5) / fans - .5) * (2 * half - .6);
    far.box(long / 2 + .12, high - .75, z, .25, 1.5, 1.4, [.6, .62, .62], { bottom: true });
    sideField(near, long / 2 + .27, high - .62, z, 1.2, 1.24, [.17, .18, .19]);
    for (let q = 0; q < 5; q++) sideField(near, long / 2 + .3, high - .55 + q * .24, z, 1.2, .05, [.7, .71, .7]);
  }
  field(near, -long / 2 + 1.4, 0, half + .05, 1.1, 2, tint(wall, .6));
  sideField(near, -long / 2 - .05, 0, 0, 2.6, 2.5, tint(wall, .62));
  for (const e of [-1, 1]) face(near, [[-long / 2, 0, e * (half + .04)], [long / 2, 0, e * (half + .04)], [long / 2, .5, e * (half + .04)], [-long / 2, .5, e * (half + .04)]], CONCRETE, [0, 0, e]);
  h.block(0, 0, long, 2 * half, eaves + rise * .6);
}

export const pighouse = h => closed(h, { eaves: 2.8, rise: h.wide * .13, fans: 2, high: 1.6, windows: true });
export const henhouse = h => closed(h, { eaves: 3.1, rise: h.wide * .12, fans: Math.max(3, Math.floor(h.wide / 2.4)), high: 1.7, windows: false });

/** Walls of concrete on three sides, a roof of clear sheets, manure in heaps */
export function* manure(h) {
  const { far, near, look, seed, drop, long, wide } = h;
  const [a, b] = [long / 2 - .3, wide / 2 - .3];
  far.box(0, -drop, -b, 2 * a, drop + 2, .25, CONCRETE);
  for (const e of [-1, 1]) far.box(e * a, -drop, 0, .25, drop + 2, 2 * b, CONCRETE);
  const n = Math.max(1, Math.round(long / 5));
  for (let k = 0; k <= n; k++) {
    const u = (k / n - .5) * 2 * a;
    far.bar([u, -drop, b], [u, 4.1, b], .08, .08, 4, STEEL);
    far.bar([u, 1.9, -b], [u, 3.1, -b], .08, .08, 4, STEEL);
  }
  yield;
  const at = (u, v, y) => [u * (a + .4), y + (v > 0 ? 4.2 : 3.1), v * (b + .5)];
  const sheet = look & 1 ? CLEAR : ROOFS[1];
  face(far, [at(-1, -1, 0), at(1, -1, 0), at(1, 1, 0), at(-1, 1, 0)], sheet, [0, 1, 0]);
  face(far, [at(-1, -1, -.1), at(1, -1, -.1), at(1, 1, -.1), at(-1, 1, -.1)], tint(sheet, .7), [0, -1, 0]);
  const heaps = Math.max(1, Math.round(long / 7));
  for (let k = 0; k < heaps; k++) {
    if (hash(seed, k, 452) < .2) continue;
    heap(far, ((k + .5) / heaps - .5) * 2 * (a - .4), -b * .3, 2 * (a - .4) / heaps, b * 1.25, 1.1 + .6 * hash(seed, k, 453), [.25, .19, .14], seed + k);
    yield;
  }
  for (let k = 0; k < n; k++) near.bar([(k / n - .5) * 2 * a, 4, b], [((k + 1) / n - .5) * 2 * a, 4, b], .06, .06, 4, STEEL);
  h.block(0, -b, 2 * a, .3, 2);
  for (const e of [-1, 1]) h.block(e * a, 0, .3, 2 * b, 2);
}

/** Open to the front; what stands in it is put there by theme.js */
export function* machines(h) {
  const { far, near, look, drop, long, wide } = h;
  const [a, b] = [long / 2 - .2, wide / 2 - .3];
  const wall = PANEL[(look >> 1) % 3];
  const colour = ROOFS[look % 4];
  const slab = (u0, u1, v0, v1, side) => { for (const s of [-1, 1]) face(far, [[u0, -drop, v0], [u1, -drop, v1], [u1, 3, v1], [u0, 3, v0]], s > 0 ? wall : tint(wall, .75), side.map(q => q * s)); };
  slab(-a, a, -b, -b, [0, 0, -1]);
  for (const e of [-1, 1]) slab(e * a, e * a, -b, b, [e, 0, 0]);
  const at = (u, v, y) => [u * (a + .35), y + (v > 0 ? 3.7 : 3), v * (b + (v > 0 ? .8 : .3))];
  face(far, [at(-1, -1, .06), at(1, -1, .06), at(1, 1, .06), at(-1, 1, .06)], colour, [0, 1, 0]);
  face(far, [at(-1, -1, 0), at(1, -1, 0), at(1, 1, 0), at(-1, 1, 0)], tint(colour, .6), [0, -1, 0]);
  for (const e of [-1, 1]) for (const s of [-1, 1]) face(far, [[e * a, 3, -b], [e * a, 3, b], [e * a, 3.62, b]], wall, [e * s, 0, 0]);
  yield;
  const n = Math.max(1, Math.round(long / 4.5));
  for (let k = 0; k <= n; k++) far.bar([(k / n - .5) * 2 * a, -drop, b], [(k / n - .5) * 2 * a, 3.65, b], .08, .08, 5, STEEL);
  far.box(0, -drop, 0, 2 * a, drop + .06, 2 * b, CONCRETE);
  for (let k = 1; k < 14; k++) near.box((k / 14 - .5) * 2 * a, .1, -b + .06, .05, 2.8, .04, tint(wall, .6));
  for (const [x, c] of [[-a + .5, [.5, .3, .2]], [-a + .8, [.45, .38, .28]], [-a + 1.05, [.5, .5, .48]]]) near.bar([x, .06, -b + .45], [x, 1.6, -b + .12], .02, .02, 4, c); // spades and forks
  h.block(0, -b, 2 * a, .2, 3);
  for (const e of [-1, 1]) h.block(e * a, 0, .2, 2 * b, 3);
}
