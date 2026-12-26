// The things of a village: name stone, pavilion with four or six sides, wooden platform (pyeongsang), drying frames with persimmons, soybean blocks or
// radish greens, wood boiler flue with its pile of logs. All of it joins the shared mesh of public/nature. Local +z is the face, x along the wall, metres.
// Sizes are usual ones and ESTIMATED: pavilions sold for villages measure 3 to 4 m, a platform 1.8 by 1.2 m.
import { hash, mix, tint } from '../nature/kit.js';

const { cos, sin, round, PI } = Math;
const POST = [.47, .32, .2];
const DECK = [.62, .46, .3];
const SHINGLE = [.27, .28, .3];
const STONE = [.6, .59, .56];
const STEEL = [.68, .69, .7];
const STRAW = [.74, .63, .4];

/** Upright boulder on a low bed of stones with the name of the village cut into its face */
export function stone(o, out, y, seed) {
  const { far, near } = out;
  const h = 1.75 + .5 * hash(seed, 1);
  const wide = 1.15 + .35 * hash(seed, 2);
  far.at(o.x, y, o.z, o.yaw);
  // a rough slab: outline in x, y; flat front for the letters
  const n = 11;
  const edge = Array.from({ length: n }, (_, i) => {
    const a = i / (n - 1) * PI;
    const k = 1 - .13 * hash(seed, i, 3);
    return [-cos(a) * wide / 2 * (1 + .12 * (1 - sin(a))) * k, h * (.28 + .72 * sin(a) ** .7) * (i % (n - 1) ? k : 1)];
  });
  const line = [[-wide * .54, -.2], ...edge, [wide * .54, -.2]];
  const front = .2;
  const back = -.2;
  for (let i = 0; i < line.length; i++) {
    const [ax, ay] = line[i];
    const [bx, by] = line[(i + 1) % line.length];
    const c = tint(STONE, .78 + .25 * hash(seed, i, 4));
    far.quad([ax * .93, ay * .96, front], [ax, ay, 0], [bx, by, 0], [bx * .93, by * .96, front], c);
    far.quad([ax, ay, 0], [ax * .9, ay * .94, back], [bx * .9, by * .94, back], [bx, by, 0], tint(c, .85));
    far.tri([0, h * .4, front], [bx * .93, by * .96, front], [ax * .93, ay * .96, front], tint(STONE, 1.04));
    far.tri([0, h * .4, back], [ax * .9, ay * .94, back], [bx * .9, by * .94, back], tint(STONE, .8));
  }
  near.at(o.x, y, o.z, o.yaw);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 2 * PI;
    near.rock(cos(a) * wide * .78, 0, sin(a) * .52, .2, .15, .17, tint(STONE, .7 + .4 * hash(seed, i, 5)), { seed: seed + i, sides: 5, rows: 2 });
  }
  // letters stand under each other, as on most of these stones
  const nx = sin(o.yaw);
  const nz = cos(o.yaw);
  const size = Math.min(.34, (h * .74) / o.name.length);
  [...o.name].forEach((letter, i) => out.text(letter, o.x + nx * .215, o.z + nz * .215, nx, nz, size * .46, y + h * .84 - (i + 1) * size, size * .92, [.13, .13, .14]));
  out.solid(o.x, o.z, .5, y + h);
}

/** Open pavilion on a raised floor. sides: 4 or 6 */
export function pavilion(o, out, y, sides) {
  const { far, near } = out;
  const r = sides === 4 ? 2.3 : 2.2;
  const eave = 1.38;
  const floor = .5;
  const top = 2.75;
  far.at(o.x, y, o.z, o.yaw);
  near.at(o.x, y, o.z, o.yaw);
  const corner = (i, q) => {
    const a = (i + .5) / sides * 2 * PI;
    return [sin(a) * q, cos(a) * q];
  };
  const ring = q => Array.from({ length: sides }, (_, i) => corner(i, q));
  far.slab(ring(r * .98), floor - .14, floor, tint(DECK, .85), { top: DECK });
  for (let i = 0; i < sides; i++) {
    const [x, z] = corner(i, r * .9);
    const [u, v] = corner(i + 1, r * .9);
    far.box(x, -.2, z, .34, .42, .34, STONE, { taper: .85 });
    far.bar([x, .2, z], [x, top, z], .09, .085, 8, POST);
    far.bar([x, top - .1, z], [u, top - .1, v], .075, .075, 5, tint(POST, .9));
    // roof: one face a side with upturned corners, soffit under it
    const [a, b] = [corner(i, r * eave), corner(i + 1, r * eave)];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const peak = [0, top + 1.35, 0];
    const [A, B, M] = [[a[0], top + .1, a[1]], [b[0], top + .1, b[1]], [mid[0], top - .08, mid[1]]];
    far.tri(A, M, peak, tint(SHINGLE, 1.05)).tri(M, B, peak, tint(SHINGLE, .95));
    far.tri(M, A, [0, top + .3, 0], tint(POST, .8)).tri(B, M, [0, top + .3, 0], tint(POST, .8));
    far.bar(A, peak, .07, .05, 4, tint(SHINGLE, .75));
    // rail on every side but the one with the step
    if (i === sides - 1) continue;
    for (const h of [.18, .5]) near.bar([x, floor + h, z], [u, floor + h, v], .035, .035, 5, POST);
    for (let k = 1; k < 7; k++) near.bar([x + (u - x) * k / 7, floor, z + (v - z) * k / 7], [x + (u - x) * k / 7, floor + .5, z + (v - z) * k / 7], .018, .018, 4, POST);
  }
  far.rock(0, top + 1.4, 0, .16, .2, .16, tint(SHINGLE, .8), { rough: 0, sides: 8, rows: 3, smooth: true });
  // boards of the floor
  for (let k = -5; k <= 5; k++) near.mark(1).box(k * .3, floor, 0, .012, .004, r * (sides === 4 ? 1.32 : 1.5), tint(DECK, .55)).mark();
  const [sx, sz] = [0, r * cos(PI / sides) + .28];
  far.box(sx, -.1, sz, 1.1, .33, .42, STONE);
  out.solid(o.x, o.z, r * .72, y + floor);
}

/** Low table of planks to sit and lie on, 2.1 by 1.5 m, with a tray of food left on it in the warm months */
export function platform(o, out, y, warm) {
  const { far, near } = out;
  far.at(o.x, y, o.z, o.yaw);
  near.at(o.x, y, o.z, o.yaw);
  for (const x of [-.92, 0, .92]) for (const z of [-.6, .6]) far.box(x, -.1, z, .1, .46, .1, POST);
  for (const z of [-.62, .62]) far.box(0, .27, z, 2.06, .1, .06, POST);
  const n = 11;
  for (let i = 0; i < n; i++) far.box(-1.05 + (i + .5) * 2.1 / n, .36, 0, 2.1 / n - .014, .045, 1.5, tint(DECK, .88 + .2 * hash(i, 6)), { bottom: false });
  if (warm) {
    near.bar([.35, .405, .1], [.35, .43, .1], .2, .22, 10, [.75, .73, .68], 1);
    near.bar([.3, .43, .06], [.3, .53, .06], .035, .035, 7, [.55, .5, .4], 1);
    near.bar([.45, .43, .16], [.45, .47, .16], .04, .05, 7, [.85, .84, .8], 1);
  }
  out.solid(o.x, o.z, .75, y + .4);
}

/** Two posts and two bars, 3 m long and 2.1 m high, in front of a wall */
function frame(S) {
  for (const x of [-1.5, 1.5]) {
    S.bar([x, -.2, 0], [x, 2.15, 0], .04, .035, 6, POST);
    S.bar([x, .5, 0], [x * .98, -.1, .35], .025, .025, 4, POST);
  }
  for (const [h, z] of [[2.1, 0], [2.02, .22]]) S.bar([-1.6, h, z], [1.6, h, z], .028, .028, 5, tint(POST, 1.15), 2);
  for (const x of [-1.5, 1.5]) S.bar([x, 2.1, 0], [x, 2.02, .22], .02, .02, 4, POST);
}

/** What hangs on a frame. dry: 0 fresh to 1 dried, for persimmons */
export function rack(o, out, y, seed, dry) {
  const { far, near } = out;
  far.at(o.x, y, o.z, o.yaw);
  near.at(o.x, y, o.z, o.yaw);
  frame(far);
  if (o.kind === 'persimmon') {
    const fruit = mix([.93, .47, .1], [.45, .19, .08], dry);
    const size = .05 - .012 * dry;
    for (let i = 0; i < 20; i++) {
      const x = -1.38 + i * .145;
      for (const [h, z] of [[2.1, 0], [2.02, .22]]) {
        const n = 7 + round(hash(seed, i, 7) * 2);
        far.quad([x - .013, h - .12 - n * .14, z], [x + .013, h - .12 - n * .14, z], [x + .013, h - .06, z], [x - .013, h - .06, z], tint(fruit, .8));
        near.bar([x, h, z], [x, h - n * .14, z], .004, .004, 3, [.85, .84, .8]);
        for (let k = 0; k < n; k++) near.rock(x + (k & 1 ? .012 : -.012), h - .13 - k * .14, z, size, size * 1.15, size, tint(fruit, .85 + .3 * hash(seed + i, k, 8)), { rough: .06, sides: 4, rows: 1, sunk: .5, smooth: true });
      }
    }
  } else if (o.kind === 'meju') {
    for (let i = 0; i < 9; i++) {
      const x = -1.25 + i * .31;
      const z = (i & 1) * .22;
      const h = 2.06 - (i & 1) * .06;
      const c = tint([.66, .5, .3], .82 + .3 * hash(seed, i, 9));
      const low = h - .62 - .12 * hash(seed, i, 10);
      far.box(x, low, z, .19, .16, .13, c, { bottom: true, taper: .92, yaw: hash(seed, i, 11) * .6 });
      for (const e of [-.05, .05]) near.bar([x, h, z], [x + e, low + .1, z + .07], .009, .009, 3, STRAW);
      near.box(x, low - .012, z, .035, .19, .15, STRAW, { bottom: true });
    }
  } else {
    for (let i = 0; i < 26; i++) {
      const [h, z] = i & 1 ? [2.1, 0] : [2.02, .22];
      const x = -1.42 + i * .113;
      const c = tint(mix([.33, .41, .19], [.5, .47, .27], hash(seed, i, 12)), .9);
      const long = .5 + .22 * hash(seed, i, 13);
      far.box(x, h - long, z, .1, long, .06, c, { taper: .45, yaw: hash(seed, i, 14) * 2, bottom: true });
      for (let k = 0; k < 4; k++) near.blade(x, h - long * .8, z, -.24, .1, k * 1.6 + i, .07, tint(c, .8 + .35 * hash(seed + i, k, 15)));
    }
  }
  for (const x of [-1.5, 1.5]) out.solid(o.x + cos(o.yaw) * x, o.z - sin(o.yaw) * x, .12, y + 2.1);
}

/** Mouth of the flue over the ground, for the smoke */
export const flueTop = o => o.top + .9;

/** Wood boiler in its small shed with the flue up the wall, and split logs stacked beside it */
export function stove(o, out, y, seed) {
  const { far, near } = out;
  far.at(o.x, y, o.z, o.yaw);
  near.at(o.x, y, o.z, o.yaw);
  far.box(-.85, 0, -.05, .85, 1.25, .8, [.24, .35, .3], { top: [.2, .29, .25] });
  near.box(-.85, .35, .36, .42, .5, .03, [.16, .17, .17], { bottom: true });
  near.box(-.85, .58, .39, .16, .03, .03, STEEL, { bottom: true });
  const h = flueTop(o);
  far.bar([-.85, 1.2, -.25], [-.85, h, -.25], .085, .085, 8, STEEL);
  far.bar([-.85, h + .05, -.25], [-.85, h + .14, -.25], .17, .03, 8, tint(STEEL, .85), 1);
  for (let row = 0; row < 6; row++) {
    for (let i = 0; i < 9; i++) {
      const x = -.2 + i * .165 + (row & 1) * .06;
      const c = tint([.4, .3, .21], .8 + .4 * hash(seed, row * 9 + i, 16));
      const S = row < 5 && i < 8 && (row + i) % 2 ? near : far;
      const q = .075 + .015 * hash(seed, row, i);
      S.bar([x, .08 + row * .15, -.32], [x, .08 + row * .15, .22], q, q, 5, c);
      const end = tint([.76, .6, .4], .85 + .25 * hash(seed, i, row));
      S.quad([x - q * .8, .08 + row * .15, .225], [x, .08 + row * .15 - q * .8, .225], [x + q * .8, .08 + row * .15, .225], [x, .08 + row * .15 + q * .8, .225], end);
    }
  }
  out.solid(o.x, o.z, .7, y + 1.2);
}
