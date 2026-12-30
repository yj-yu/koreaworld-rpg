// Towers to look out from: a frame of steel or timber with a flight of stairs in every storey and a roofed deck. The tall ones with a cabin are models of
// landmarks or buildings of the game.
// ESTIMATED: everything but the place, and the height where the map has it. Steps 17 cm high at most and rails of 1.1 to 1.2 m as for stairs of public buildings.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { pointedRoof } from '../../countryside/village/roofs.js';
import { blockRect, level } from '../stand.js';
import { CONCRETE, DARK, RAIL, WOOD, ZINC } from './colours.js';
import { handrail } from './round.js';

export const STOREY = 3;
export const STOREYS = 3; // of a section
export const storeysOf = ({ high }) => Math.max(1, Math.round((high - 2.8) / STOREY));

const lookOf = look => (look % 3 ? { post: ZINC, floor: WOOD, roof: [.3, .33, .36] } : { post: tint(WOOD, .85), floor: WOOD, roof: [.36, .28, .22] });

/** Storeys of the frame: posts, landings and stairs, which go to and fro */
export function* frame({ mast, part }, f, out) {
  const { half: a, deep: b, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, a, b);
  const { post, floor } = lookOf(look);
  const n = storeysOf(mast);
  for (let i = part * STOREYS; i < Math.min(n, (part + 1) * STOREYS); i++) {
    const [y0, y1] = [i * STOREY, (i + 1) * STOREY];
    for (const [x, z] of [[-a, b], [a, b], [a, -b], [-a, -b]]) far.bar([x, i ? y0 : -drop, z], [x, y1, z], .09, .09, 4, post);
    for (const e of [-1, 1]) {
      strip(far, [-a, y1 - .1, e * b], [a, y1 - .1, e * b], .1, [0, 1, 0], post);
      strip(far, [e * a, y1 - .1, -b], [e * a, y1 - .1, b], .1, [0, 1, 0], post);
      strip(near, [-a, y0, e * b], [a, y1, e * b], .035, [0, 1, 0], post);
    }
    // a flight on one side from end to end, the landing on the other end
    const way = i % 2 ? -1 : 1;
    const side = way * b * .5;
    const [from, to] = [-way * a * .62, way * a * .62];
    strip(far, [from, y0, side], [to, y1, side], b * .4, [0, 0, 1], floor);
    for (const e of [-1, 1]) handrail(near, [[from, y0, side + e * b * .4], [to, y1, side + e * b * .4]], RAIL);
    const steps = 9;
    for (let k = 1; k <= steps; k++) strip(near, [from + (to - from) * k / (steps + 1), y0 + STOREY * k / (steps + 1) + .03, side - b * .4], [from + (to - from) * k / (steps + 1), y0 + STOREY * k / (steps + 1) + .03, side + b * .4], .02, [0, 1, 0], DARK);
    if (i < n - 1) far.box(way * a * .81, y1 - .12, 0, a * .38, .12, 2 * b, floor, { bottom: true });
    yield;
  }
  if (part) return;
  for (const [x, z] of [[-a, b], [a, b], [a, -b], [-a, -b]]) {
    far.box(x, -drop, z, .5, drop + .15, .5, CONCRETE[1]);
    f.solid(out, x, z, .2, STOREY * n);
  }
  blockRect(f, out, 0, b * .5, 1.2 * a, b * .8, ground + STOREY); // under the lowest flight
}

/** The deck on top with its rail and roof */
export function* deck({ mast }, f, out) {
  const { half: a, deep: b, look } = mast;
  const { far, near } = level(f, out, a, b);
  const { post, floor, roof } = lookOf(look);
  const y = storeysOf(mast) * STOREY;
  const [w, d] = [a + .5, b + .5];
  far.box(0, y - .14, 0, 2 * w, .14, 2 * d, floor, { bottom: true });
  const rim = [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]];
  handrail(far, rim, RAIL, { closed: true, high: 1.2, half: .03 });
  yield;
  for (let i = 0; i < 4; i++) {
    const [p, q] = [rim[i], rim[(i + 1) % 4]];
    const m = Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / .22);
    for (let k = 1; k < m; k++) {
      const [x, z] = [p[0] + (q[0] - p[0]) * k / m, p[2] + (q[2] - p[2]) * k / m];
      strip(near, [x, y + .1, z], [x, y + 1.18, z], .01, [Math.SQRT1_2, 0, Math.SQRT1_2], RAIL);
    }
  }
  yield;
  if (look % 4 === 3) return; // open to the sky
  for (const [x, z] of [[-a, b], [a, b], [a, -b], [-a, -b]]) far.bar([x, y, z], [x, y + 2.4, z], .07, .07, 4, post);
  pointedRoof(far, near, { n: 4, r: Math.max(a, b) * 1.42 + .5, y: y + 2.4, rise: .4 * Math.max(a, b) + .3, col: roof, wood: post });
}
