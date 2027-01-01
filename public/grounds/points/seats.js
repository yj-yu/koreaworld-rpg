// Benches of parks, squares and trails. They look to +z. ESTIMATED: all shapes; a seat 0.43 to 0.45 m high, a back up to 0.85 m, as park benches usually are.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { block as outlined, blockRect, blockRound, level } from '../stand.js';
import { CONCRETE, DARK, GRANITE, STEEL, WOOD, pick } from '../standing/colours.js';

const UP = .44;
const SLAB = [WOOD, [.4, .33, .26], STEEL, GRANITE]; // by the material in the look: wood, plastic made to look like it, metal, stone
const FRAME = [DARK, STEEL, [.3, .27, .24]];

export const materialOf = look => look & 3;
const colourOf = look => tint(SLAB[materialOf(look)], .86 + .04 * (look >> 2 & 7));

/** Lines between the boards of a seat w wide and d deep */
function gaps(S, w, d, y, colour) {
  for (let i = 1; i < 4; i++) {
    const v = (i / 4 - .5) * d;
    S.quad([-w / 2, y, v + .008], [w / 2, y, v + .008], [w / 2, y, v - .008], [-w / 2, y, v - .008], colour);
  }
}

/** A seat of boards on two frames, with a back or without */
export function* bench(site, f, out) {
  const { wide: w, look, kind } = site;
  const { far, near, drop, high } = level(f, out, w / 2, .25);
  const colour = colourOf(look);
  const frame = pick(FRAME, look >> 4);
  const back = kind === 'bench';
  const d = back ? .44 : .42;
  far.box(0, UP - .05, 0, w, .05, d, tint(colour, .9), { top: colour, bottom: true });
  const legs = w > 2.6 ? [-w / 2 + .2, 0, w / 2 - .2] : [-w / 2 + .2, w / 2 - .2];
  for (const x of legs) far.box(x, -drop, 0, .07, UP - .05 + drop, d - .06, frame);
  if (back) { // it leans to the back a little
    const [y0, y1, z0, z1, t] = [UP + .1, UP + .42, -d / 2 + .02, -d / 2 - .07, .035];
    const x = w / 2;
    far.quad([-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1], colour).quad([x, y0, z0 - t], [-x, y0, z0 - t], [-x, y1, z1 - t], [x, y1, z1 - t], tint(colour, .85));
    far.quad([-x, y1, z1], [x, y1, z1], [x, y1, z1 - t], [-x, y1, z1 - t], tint(colour, 1.08));
  }
  blockRect(f, out, 0, back ? -.05 : 0, w, d, high + UP);
  yield;
  if (materialOf(look) !== 2) gaps(near, w, d, UP + .003, tint(colour, .45));
  for (const x of legs) {
    near.box(x, -drop, 0, .1, drop + .02, d + .02, tint(frame, .85));
    if (!back) continue;
    strip(near, [x, UP - .05, -d / 2], [x, UP + .4, -d / 2 - .08], .025, [1, 0, 0], frame);
    if (x === 0 || look & 32) continue;
    near.box(x, UP + .2, .02, .05, .035, d - .08, tint(colour, .8), { bottom: true }); // arm rest
    near.box(x, UP, d / 2 - .07, .035, .2, .035, frame);
  }
  if (back) strip(near, [-w / 2, UP + .26, -d / 2 - .021], [w / 2, UP + .26, -d / 2 - .021], .008, [0, 1, 0], tint(colour, .45));
}

/** A block of granite or concrete, some with a seat of wood on top */
export function* block(site, f, out) {
  const { wide: w, deep: d, look } = site;
  const { far, near, drop, high } = level(f, out, w / 2, d / 2);
  const stone = tint(look & 4 ? CONCRETE : GRANITE, .88 + .03 * (look >> 3 & 7));
  const wooden = look & 32;
  far.box(0, -drop, 0, w, drop + UP - (wooden ? .06 : 0), d, stone, { top: tint(stone, 1.1) });
  if (wooden) far.box(0, UP - .06, 0, w - .06, .06, d - .06, WOOD, { top: tint(WOOD, 1.1) });
  blockRect(f, out, 0, 0, w, d, high + UP);
  yield;
  if (wooden) gaps(near, w - .06, d - .06, UP + .003, tint(WOOD, .45));
  for (let i = 1; i < w / 1.2; i++) near.box(-w / 2 + i * 1.2, 0, 0, .012, UP - .07, d + .006, tint(stone, .6));
}

/** Eight seats round a tree. The tree is one of the game or none */
export function* round(site, f, out) {
  const r = site.wide / 2;
  const { far, near, drop, high } = level(f, out, r);
  const colour = tint(WOOD, .95);
  const inner = Math.max(.3, r - .45);
  const at = (q, t, y) => [q * Math.cos(t), y, q * Math.sin(t)];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => k / n * 2 * Math.PI);
    far.quad(at(r, b, UP), at(r, a, UP), at(inner, a, UP), at(inner, b, UP), colour);
    far.quad(at(r, b, UP - .07), at(r, a, UP - .07), at(r, a, UP), at(r, b, UP), tint(colour, .8));
    far.quad(at(r - .1, b, -drop), at(r - .1, a, -drop), at(r - .1, a, UP - .07), at(r - .1, b, UP - .07), GRANITE);
    far.quad(at(inner, a, 0), at(inner, b, 0), at(inner, b, UP), at(inner, a, UP), tint(GRANITE, .85));
    for (const k of [.33, .66]) {
      const q = inner + (r - inner) * k;
      near.quad(at(q + .008, b, UP + .004), at(q + .008, a, UP + .004), at(q - .008, a, UP + .004), at(q - .008, b, UP + .004), tint(colour, .45));
    }
  }
  blockRound(f, out, 0, 0, r, high + UP);
  yield;
}

/** A long low seat along a line of the map: the wall of a flower bed, the edge of a square */
export function* long(site, f, out) {
  const colour = tint(site.look & 4 ? CONCRETE : GRANITE, .95);
  for (let i = 1; i < site.points.length; i++) {
    const [[a, b], [c, d]] = [site.points[i - 1], site.points[i]];
    const l = Math.hypot(c - a, d - b);
    if (l < .1) continue;
    const n = Math.ceil(l / 4);
    for (let k = 0; k < n; k++) {
      const [u, v] = [a + (c - a) * (k + .5) / n, b + (d - b) * (k + .5) / n];
      const turn = Math.atan2(b - d, c - a);
      // the points are places of the world counted from the middle: this site has no turn of its own
      const { far, drop, high } = level(f, out, l / n / 2, .2, u, v, turn);
      far.box(0, -drop, 0, l / n, drop + UP, site.deep, colour, { top: tint(colour, 1.1) });
      const [s, q] = [Math.sin(turn), Math.cos(turn)];
      const corner = ([p, r]) => [u + q * p + s * r, v - s * p + q * r];
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => f.world(...corner([p * l / n / 2, r * site.deep / 2])));
      outlined(out, P, high + UP);
      yield;
    }
  }
}
