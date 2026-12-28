// What stands in a dog park: the lock of two gates, agility obstacles, bench, board, bags.
//   READ from the FCI Agility Obstacle Guidelines: A-frame 1.7 m high of ramps 2.7 by 0.9 m; dog walk 1.2 to 1.3 m high of three planks 3.6 to 3.8 m long and 0.3 m wide;
//   see-saw of one such plank, 0.6 m high; 12 weave poles 0.6 m apart, 1 to 1.2 m high; tunnel 0.6 m wide, 3 to 6 m long; hurdle 1.2 to 1.3 m wide, at most 0.6 m
//   high, its wings 1 m or more; tyre 0.5 to 0.6 m wide, 0.8 m to its middle; contact zones 0.9 m on planks, 1.06 m on the A-frame. ESTIMATED: colours, all else.
import { tint } from '../../nature/kit.js';
import { DARK, STEEL, WHITE } from '../../countryside/town/forms.js';

const BLUE = [.2, .36, .52];
const CONTACT = [.82, .66, .22]; // the zones a dog has to touch
const WOOD = [.5, .4, .29];
const GREEN = [.2, .37, .26];
const { PI, cos, sin, hypot } = Math;

/** Plank with a foot side: from a to b [y, z], `wide` across */
function plank(S, [y0, z0], [y1, z1], wide, colour, thick = .05) {
  const l = hypot(y1 - y0, z1 - z0);
  const [ny, nz] = [(z1 - z0) / l * thick, -(y1 - y0) / l * thick];
  const [a, b] = [-wide / 2, wide / 2];
  const P = [[y0, z0], [y1, z1], [y1 - ny, z1 - nz], [y0 - ny, z0 - nz]];
  const at = (x, [y, z]) => [x, y, z];
  P.forEach((p, i) => {
    const q = P[(i + 1) % 4];
    S.quad(at(a, p), at(a, q), at(b, q), at(b, p), i ? tint(colour, .75) : colour);
  });
  S.quad(...[3, 2, 1, 0].map(i => at(a, P[i])), tint(colour, .85)).quad(...P.map(p => at(b, p)), tint(colour, .85));
}

/** A ramp whose lowest part is a contact zone. foot, top: [y, z] */
function ramp(S, foot, top, wide, zone) {
  const l = hypot(top[0] - foot[0], top[1] - foot[1]);
  const mid = [0, 1].map(k => foot[k] + (top[k] - foot[k]) * zone / l);
  const pair = foot[1] < top[1] ? [[foot, mid], [mid, top]] : [[mid, foot], [top, mid]];
  const colours = foot[1] < top[1] ? [CONTACT, BLUE] : [CONTACT, BLUE];
  pair.forEach(([a, b], i) => plank(S, a, b, wide, colours[i]));
}

/** Slats across a ramp every 25 cm */
function slats(S, foot, top, wide, from) {
  const l = hypot(top[0] - foot[0], top[1] - foot[1]);
  for (let t = from; t < l - .1; t += .25) S.box(0, foot[0] + (top[0] - foot[0]) * t / l, foot[1] + (top[1] - foot[1]) * t / l, wide, .015, .025, WHITE);
}

export function* aframe(h) {
  const { far, near } = h;
  const reach = Math.sqrt(2.7 ** 2 - 1.7 ** 2);
  for (const e of [-1, 1]) {
    ramp(far, [.04, e * reach], [1.7, 0], .9, 1.06);
    slats(near, [.04, e * reach], [1.7, 0], .88, 1.2);
    for (const x of [-.4, .4]) near.bar([x, .02, e * .95], [x, 1.02, e * .95], .025, .025, 4, STEEL);
    for (const t of [.35, .8]) h.solid(0, e * reach * t, .45, 1.7 * (1 - t) + .1);
  }
  h.solid(0, 0, .45, 1.7);
}

export function* walk(h) {
  const { far, near, drop } = h;
  const [high, half] = [1.25, 1.85];
  const reach = Math.sqrt(3.7 ** 2 - high ** 2);
  plank(far, [high, -half], [high, half], .3, BLUE);
  for (const e of [-1, 1]) {
    ramp(far, [.04, e * (half + reach)], [high, e * half], .3, .9);
    slats(near, [.04, e * (half + reach)], [high, e * half], .3, 1);
    for (const x of [-.3, .3]) far.bar([x, -drop, e * half], [x * .4, high, e * half], .03, .03, 4, STEEL);
    near.bar([-.2, .5, e * half], [.2, .5, e * half], .02, .02, 4, STEEL);
    for (const t of [0, .25, .5]) h.solid(0, e * (half + reach * t), .25, high * (1 - t));
  }
  for (const z of [-1.2, -.6, 0, .6, 1.2]) h.solid(0, z, .3, high);
}

export function* seesaw(h) {
  const { far, near, drop } = h;
  const half = Math.sqrt(1.85 ** 2 - .57 ** 2);
  const at = t => [.6 + t * .56, t * half];
  plank(far, at(-1), at(-.51), .3, CONTACT);
  plank(far, at(-.51), at(.51), .3, BLUE);
  plank(far, at(.51), at(1), .3, CONTACT);
  for (const e of [-1, 1]) far.bar([e * .22, -drop, e * .2], [e * .16, .55, 0], .03, .03, 4, STEEL).bar([e * .22, -drop, -e * .2], [e * .16, .55, 0], .03, .03, 4, STEEL);
  near.bar([-.2, .52, 0], [.2, .52, 0], .025, .025, 5, DARK, 2);
  for (const z of [-1.2, -.4, .4, 1.2]) h.solid(0, z, .22, .6 + z / half * .56);
}

/** Pole in stripes on two wings */
export function* jump(h) {
  const { far, near } = h;
  for (const e of [-1, 1]) {
    far.bar([e * .64, 0, 0], [e * .64, 1.05, 0], .025, .025, 4, WHITE, 1).bar([e * 1.12, 0, 0], [e * 1.12, .75, 0], .025, .025, 4, WHITE, 1);
    far.bar([e * .64, 1, 0], [e * 1.12, .73, 0], .02, .02, 4, BLUE);
    far.bar([e * .64, .12, 0], [e * 1.12, .12, 0], .02, .02, 4, BLUE);
    for (const k of [1, 2, 3]) near.bar([e * (.64 + k * .12), .12, 0], [e * (.64 + k * .12), 1 - k * .07, 0], .015, .015, 4, WHITE);
    for (const x of [.64, 1.12]) near.bar([e * x, .03, -.25], [e * x, .03, .25], .02, .02, 4, STEEL);
    h.solid(e * .88, 0, .28, .9);
  }
  const high = [.6, .5, .4, .3][h.look % 4];
  for (let k = 0; k < 5; k++) far.bar([-.62 + k * .248, high, 0], [-.372 + k * .248, high, 0], .02, .02, 5, k % 2 ? [.75, .2, .15] : WHITE);
}

/** Tube of cloth on hoops, open at both ends, held down by sand bags */
export function* tunnel(h, long) {
  const { far, near } = h;
  const [r, sides, n] = [.3, 9, Math.round(long / .75)];
  const colour = [BLUE, [.62, .22, .18], [.72, .58, .2]][h.look % 3];
  const at = (k, i, s = r) => [s * cos(i / sides * 2 * PI), r + s * sin(i / sides * 2 * PI), (k / n - .5) * long];
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < sides; i++) {
      far.quad(at(k + 1, i), at(k, i), at(k, i + 1), at(k + 1, i + 1), tint(colour, k % 2 ? .9 : 1.05));
      near.quad(at(k, i, r * .97), at(k + 1, i, r * .97), at(k + 1, i + 1, r * .97), at(k, i + 1, r * .97), tint(colour, .45));
    }
    if (k % 5 === 4) yield;
    if (k % 2) for (const e of [-1, 1]) near.rock(e * .36, .06, (k / n - .5) * long, .1, .08, .16, [.55, .5, .4], { seed: k, sides: 5, rows: 1, rough: .2 });
    h.solid(0, ((k + .5) / n - .5) * long, .35, .6);
  }
}

export function* weave(h) {
  const { far, near } = h;
  far.box(0, 0, 0, .07, .01, 6.7, STEEL);
  for (let k = 0; k < 12; k++) {
    const z = (k - 5.5) * .6;
    far.bar([0, 0, z], [0, 1.1, z], .02, .02, 5, k % 2 ? WHITE : BLUE, 1);
    near.bar([0, .45, z], [0, .62, z], .023, .023, 5, CONTACT);
    near.box(k % 2 ? .12 : -.12, 0, z, .24, .012, .04, STEEL);
    h.solid(0, z, .06, 1.1);
  }
}

export function* tyre(h) {
  const { far, near } = h;
  const [y, r] = [.8, .33];
  for (const e of [-1, 1]) {
    far.bar([e * .75, 0, 0], [e * .75, 1.4, 0], .03, .03, 5, WHITE, 1);
    near.bar([e * .75, .03, -.28], [e * .75, .03, .28], .025, .025, 4, STEEL);
    near.bar([e * .75, y, 0], [e * r, y, 0], .01, .01, 3, DARK);
    h.solid(e * .75, 0, .1, 1.4);
  }
  far.bar([-.75, 1.38, 0], [.75, 1.38, 0], .03, .03, 5, WHITE);
  near.bar([0, 1.38, 0], [0, y + r, 0], .01, .01, 3, DARK);
  const at = i => [r * cos(i / 12 * 2 * PI), y + r * sin(i / 12 * 2 * PI), 0];
  for (let i = 0; i < 12; i++) far.bar(at(i), at(i + 1), .05, .05, 5, i % 3 ? BLUE : CONTACT);
}

/** A small yard with a gate to the outside and one to the inside, so that no dog slips out. +z looks outwards */
export function* lock(h) {
  const { far, near } = h;
  const [a, b, high] = [1.2, 1.1, 1.5];
  const run = (S, p, q, r, y) => S.bar([p[0], y, p[1]], [q[0], y, q[1]], r, r, 4, GREEN);
  const panel = (p, q) => {
    for (const y of [.12, high - .05]) run(far, p, q, .022, y);
    const l = hypot(q[0] - p[0], q[1] - p[1]);
    for (let k = 1; k < l / .13; k++) {
      const [x, z] = [0, 1].map(i => p[i] + (q[i] - p[i]) * k * .13 / l);
      near.bar([x, .12, z], [x, high - .05, z], .008, .008, 3, GREEN);
    }
  };
  for (const x of [-a, a]) for (const z of [-b, b]) {
    far.bar([x, -h.drop, z], [x, high + .1, z], .045, .045, 6, GREEN, 1);
    h.solid(x, z, .08, high);
  }
  for (const x of [-a, a]) {
    panel([x, -b], [x, b]);
    h.block(x, 0, .1, 2 * b, high);
  }
  yield;
  // the gates: 1.1 m of each side opens, both stand a little open
  for (const [z, turn] of [[b, 1], [-b, -1]]) {
    far.bar([0, -h.drop, z], [0, high + .1, z], .045, .045, 6, GREEN, 1);
    panel([turn * a, z], [0, z]);
    h.block(turn * a / 2, z, a, .1, high);
    panel([0, z], [-turn * 1.02, z + turn * -.55]);
    near.box(-turn * .85, .85, z - turn * .46, .16, .1, .08, DARK, { bottom: true });
  }
}

/** Bags in a box on a post, a bin beside it */
export function* post(h) {
  const { far, near, drop } = h;
  far.bar([-.2, -drop, 0], [-.2, 1.5, 0], .035, .035, 5, GREEN, 1);
  far.box(-.2, 1.05, .07, .3, .42, .12, GREEN, { bottom: true });
  near.box(-.2, 1.08, .14, .14, .05, .03, DARK, { bottom: true });
  far.bar([.22, -drop, 0], [.22, .75, 0], .19, .19, 9, tint(GREEN, 1.2), 1);
  near.bar([.22, .75, 0], [.22, .8, 0], .2, .2, 9, DARK, 1);
  h.solid(0, 0, .35, 1.2);
}

/** Board with the rules of the place. look & 1: the part for small dogs. All that is written there are the two parts every such place has */
export function* board(h) {
  const { far, near, drop, look } = h;
  for (const x of [-.45, .45]) far.bar([x, -drop, 0], [x, 1.95, 0], .035, .035, 5, WOOD, 1);
  far.box(0, .95, 0, .95, .95, .05, WHITE, { bottom: true });
  near.box(0, 1.6, .03, .95, .3, .015, GREEN, { bottom: true });
  h.text(look & 1 ? '소형견 놀이터' : '중대형견 놀이터', 0, .06, .4, 1.68, .13, WHITE);
  for (let k = 0; k < 6; k++) near.box(-.03 - .04 * (k % 3), 1.46 - k * .08, .03, .7 - .08 * (k % 3), .022, .012, [.4, .42, .42], { bottom: true });
  h.solid(0, 0, .4, 1.9);
}
