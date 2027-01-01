// Works of art: steel and bronze in plain shapes, pillars, stones, a wall in relief, standing frames. ESTIMATED: all of it. The shape is drawn from the place, so that it stays
// the same, and copies no real work; the plate on the base is blank.
import { hash, mix, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRect, blockRound, level } from '../stand.js';
import { DARK, GRANITE, STEEL } from '../standing/colours.js';

const CAST = [[.62, .64, .65], [.3, .27, .21], [.66, .64, .6]];        // steel, bronze, stone
const PAINT = [[.55, .23, .17], [.24, .34, .44], [.72, .6, .3], [.3, .4, .34], [.68, .67, .64]];

/** Colour of a work: by its material where the map has one (low bits), else the usual one of its kind or paint */
export function castOf(look, usual = 0) {
  const made = look & 3;
  const shade = .9 + .05 * (look >> 2 & 3);
  if (made < 3) return tint(CAST[made], shade);
  return tint(usual ? CAST[usual] : hash(look, 62) < .55 ? CAST[0] : PAINT[look >> 2 & 3], shade);
}

/** A base of granite with a blank plate to the front. Metres wide and high */
export function plinth({ far, near, drop }, wide, high, look) {
  const stone = tint(GRANITE, .86 + .05 * (look >> 4));
  far.box(0, -drop, 0, wide + .3, drop + .12, wide + .3, tint(stone, .85));
  far.box(0, .12, 0, wide, high - .12, wide, stone, { taper: .94, top: tint(stone, 1.08) });
  if (high > .4) near.box(0, Math.min(high - .32, high * .5), wide / 2, .42, .24, .02, DARK, { bottom: true });
}

/** A square bar through points [x, y, z], each cut across the way it runs */
function bent(S, P, half, colour, closed) {
  const n = P.length;
  const cut = P.map((p, i) => {
    const [a, b] = [P[closed ? (i || n) - 1 : Math.max(0, i - 1)], P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [-dy / l * half, dx / l * half];
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, e]) => [p[0] + ux * s, p[1] + uy * s, p[2] + e * half]);
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [A, B] = [cut[i], cut[(i + 1) % n]];
    for (let k = 0; k < 4; k++) S.quad(A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k], tint(colour, [1, 1, .85, .95][k]));
  }
}

// ---- shapes of steel, each h metres high and w wide on y ----

/** A ring that stands on its edge, a smaller one within */
function* rings(S, w, h, y, colour, seed) {
  const n = 14;
  const [r, t] = [Math.min(w * .5, h * .5), .05 + .03 * hash(seed, 1)];
  const circle = (q, cx, cy, z) => Array.from({ length: n }, (_, i) => [cx + q * Math.cos(i / n * 2 * Math.PI), cy + q * Math.sin(i / n * 2 * Math.PI), z]);
  bent(S, circle(r - t, 0, y + r, 0), t, colour, true);
  yield;
  bent(S, circle((r - t) * .55, r * .25, y + r * .72, .06), t * .8, tint(colour, .85), true);
}

/** Boxes on top of each other, each turned a little */
function* tower(S, w, h, y, colour, seed) {
  const n = 9;
  const turn = (.12 + .2 * hash(seed, 2)) * (seed & 1 ? 1 : -1);
  for (let i = 0; i < n; i++) {
    const k = w * (.62 - .3 * i / n);
    S.box(0, y + h * i / n, 0, k, h / n * .92, k * .5, tint(colour, .85 + .3 * i / n), { yaw: i * turn, bottom: true });
  }
  yield;
}

/** Two sails that lean to each other */
function* sails(S, w, h, y, colour, seed) {
  const n = 6;
  for (const e of [-1, 1]) {
    const edge = i => {
      const t = i / n;
      const half = w * .32 * Math.sqrt(1 - t) + .03;
      const x = e * w * .24 * (1 - t * t * .8) + e * .02;
      return [[x - half * .4, y + h * t * (e > 0 ? 1 : .8), -half], [x + half * .4, y + h * t * (e > 0 ? 1 : .8), half]];
    };
    for (let i = 0; i < n; i++) {
      const [[a, b], [c, d]] = [edge(i), edge(i + 1)];
      S.quad(a, b, d, c, tint(colour, e > 0 ? 1 : .8)).quad(b, a, c, d, tint(colour, e > 0 ? .9 : .7));
    }
    yield;
  }
  if (seed & 1) S.bar([0, y, 0], [0, y + h * .6, 0], .03, .03, 5, tint(colour, .7), 1);
}

/** A row of upright plates that makes a wave */
function* wave(S, w, h, y, colour, seed) {
  const n = 9;
  const phase = hash(seed, 3) * 6.28;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    S.box((t - .5) * w, y, 0, .09, h * (.55 + .42 * Math.sin(phase + t * 4.4)), w * .38 * (.7 + .3 * Math.cos(phase + t * 3)), mix(colour, tint(colour, .7), t));
  }
  yield;
}

const STEELS = [rings, tower, sails, wave];

export function* steel(site, f, out) {
  const { wide, high, look } = site;
  const at = level(f, out, wide / 2);
  const w = Math.min(wide, 3.4);
  const base = Math.min(.5, high * .16);
  plinth(at, w * .8, base, look);
  blockRect(f, out, 0, 0, w, w * .8, at.high + high);
  yield;
  yield* STEELS[Math.floor(hash(look, Math.round(site.x), Math.round(site.z)) * STEELS.length)](at.far, w * .85, high - base, base, castOf(look), look);
}

/** A pillar of drums or a slim needle */
export function* pillar(site, f, out) {
  const { wide, high, look } = site;
  const at = level(f, out, wide / 2);
  const w = Math.min(wide, 2.2);
  const base = Math.min(.6, high * .18);
  plinth(at, w, base, look);
  blockRect(f, out, 0, 0, w, w, at.high + high);
  yield;
  const colour = castOf(look, 2);
  const r = w * .24;
  if (look & 4) {
    at.far.box(0, base, 0, r * 1.7, high - base, r * 1.7, colour, { taper: .45 });
    at.near.box(0, base + (high - base) * .3, 0, r * 1.75, .05, r * 1.75, tint(colour, .8), { bottom: true, taper: 1 });
    return;
  }
  const n = 4;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => base + (high - base) * k / n);
    const k = 1 - .1 * i + .22 * (hash(look, i, 63) - .5);
    at.far.bar([0, a, 0], [0, b, 0], r * k, r * k * .95, 8, tint(colour, .84 + .12 * (i % 2)), 1);
  }
}

/** A standing boulder on a low bed, blank */
export function* stone(site, f, out) {
  const { wide, deep, high, look } = site;
  const { far, near, high: ground, drop } = level(f, out, wide / 2, deep / 2);
  const colour = tint(GRANITE, .72 + .06 * (look >> 2 & 3));
  far.box(0, -drop, 0, wide, drop + .22, deep, tint(GRANITE, .95));
  far.rock(0, .05, 0, wide * .4, high * .62, deep * .3, colour, { seed: look + 3, rough: .22, sunk: .2, sides: 8, rows: 4 });
  for (let i = 0; i < 4; i++) near.rock((i - 1.5) * wide * .28, .2, deep * .4, .1, .08, .08, tint(colour, .9), { seed: i + look, sides: 5, rows: 2 });
  blockRect(f, out, 0, 0, wide, deep, ground + high * .9);
  yield;
}

/** A wall with shapes that stand out from it */
export function* relief(site, f, out) {
  const { wide, deep, high, look } = site;
  const { far, near, high: ground, drop } = level(f, out, wide / 2, deep / 2);
  const wall = tint(GRANITE, .9);
  const colour = castOf(look, 1);
  far.box(0, -drop, 0, wide, drop + .3, deep, tint(wall, .85));
  far.box(0, .3, -.05, wide - .2, high - .3, .35, wall);
  far.box(0, .5, .13, wide - .6, high - .75, .06, tint(colour, .75), { bottom: true });
  blockRect(f, out, 0, 0, wide, deep, ground + high);
  yield;
  const n = Math.max(3, Math.round(wide / .55));
  for (let i = 0; i < n; i++) {
    const h = k => hash(look, i, 70 + k);
    const x = ((i + .5) / n - .5) * (wide - .9);
    const tall = (high - 1) * (.45 + .4 * h(1));
    far.box(x, .56, .19, .2 + .12 * h(2), tall, .08, colour, { bottom: true, taper: .6 });
    near.bar([x, .56 + tall + .1, .16], [x, .56 + tall + .1, .24], .09, .07, 6, tint(colour, 1.1), 1);
  }
}

/** Open frames behind one another, each turned a little */
export function* frames(site, f, out) {
  const { wide, high, look } = site;
  const w = Math.min(wide, 3);
  const { far, high: ground, drop } = level(f, out, w / 2);
  const colour = tint(PAINT[look >> 2 & 3], .95);
  far.box(0, -drop, 0, w, drop + .1, w, tint(GRANITE, .88));
  const n = 4;
  for (let i = 0; i < n; i++) {
    const z = ((i + .5) / n - .5) * w * .8;
    const [a, h] = [w * (.42 - .05 * i), high * (1 - .13 * i)];
    bent(far, [[-a, .1, z], [-a, h, z], [a, h, z], [a, .1, z]], .045, i % 2 ? STEEL : colour, false);
    yield;
  }
  for (const e of [-1, 1]) strip(far, [e * w * .3, .12, -w * .4], [e * w * .3, .12, w * .4], .04, [1, 0, 0], tint(colour, .7));
  blockRound(f, out, 0, 0, w * .45, ground + high);
}
