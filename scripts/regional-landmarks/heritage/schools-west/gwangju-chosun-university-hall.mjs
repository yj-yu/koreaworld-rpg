// Main hall of Chosun University, Gwangju: a white row of nineteen steep gables, five from 1954 in the middle and the rest
// added on both sides until it reached some 370 m, with a round tower at each end. It stands along the foot of the mountain.
import { addStrut } from '../../../lib/honam-kit.mjs';
import { toLocal } from '../../../lib/modern-kit.mjs';
import { turned } from '../modern-west/parts-site.mjs';
import { canopy, gabledBlock, rotunda } from './parts-gablerow.mjs';
import { groundIn, placeAt, publish, start } from './parts-site.mjs';

const POINT = [35.142736, 126.934694], RY = -1.4, b = start(1954);
// The front as mapped, metres east and south of the official point: north wing, middle, south wing.
const NORTH = [[-36.6, -134.6], [-9.7, -24.2]], MIDDLE = [[-9.8, -24.2], [-9.8, 27]], SOUTH = [[0, 28.9], [12.3, 141.9]];
const small = { w: 15.5, depth: 13, floors: 4, rise: 8.6, cols: 5, eyes: 3 }, outer = { w: 16, depth: 27, floors: 6, rise: 9.6, cols: 6, belt: 5 }, tall = { w: 20, depth: 32, front: 5, floors: 7, rise: 13, cols: 8 };
const inner = { w: 10, depth: 18, floors: 5, rise: 7, cols: 4, eyes: 3 }, centre = { w: 11.2, depth: 21, front: 1.6, floors: 6, rise: 8.6, cols: 4, eyes: 3 };
const five = Array(5).fill(small);

// Lay blocks along a front line. Every block stands on the ground before it, so the row steps down with the hill.
function lay([p, q], blocks) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, ry = Math.atan2(-dz, dx), k = L / blocks.reduce((s, o) => s + o.w, 0);
  const at = (u, d) => [p[0] + dx * u - dz * d, p[1] + dz * u + dx * d], t = turned(b, ...toLocal(...at(L / 2, 0), RY), ry - RY);
  let u = 0;
  return blocks.map(o => {
    const w = o.w * k, c = u + w / 2, [g] = groundIn(POINT, [at(c, (o.front ?? 0) + 2.5)]), y0 = g + .5; u += w;
    return { ...o, t, cx: c - L / 2, y0, world: at(c, o.front ?? 0), ...gabledBlock(t, { ...o, w: w - .02, cx: c - L / 2, y0 }) };
  });
}
const north = lay(NORTH, [{ ...outer, sides: [22, 0] }, { ...tall, sides: [5, 7.5] }, ...five]);
const middle = lay(MIDDLE, [{ ...inner, sides: [7.5, 0] }, inner, { ...centre, sides: [2.4, 2.4] }, inner, { ...inner, sides: [0, 7.5] }]);
const south = lay(SOUTH, [...five, { ...tall, sides: [7.5, 5] }, { ...outer, sides: [0, 22] }]);

// Entrances: under the middle gable, and beside the tall gable of each wing.
canopy(middle[2].t, middle[2].cx, 1.6, 9, 4.2, middle[2].y0, 3.6);
canopy(north[2].t, north[2].cx - 1.5, 0, 9.5, 5.6, north[2].y0, 3.4); canopy(south[4].t, south[4].cx + 1.5, 0, 9.5, 5.6, south[4].y0, 3.4);
for (const o of [north[1], middle[2], south[5]]) addStrut(o.t, [o.cx, o.apex, (o.front ?? 0) - 1], [o.cx, o.apex + 5.5, (o.front ?? 0) - 1], .07, 0x8f9496);

// Round towers at the mapped rings, five storeys.
const towers = [[-26, -173.6, 14.6, .35], [40.2, 171.8, 14, -.35]].map(([x, z, r, turn]) => {
  const [g] = groundIn(POINT, [[x - r, z]]), [X, Z] = toLocal(x, z, RY); rotunda(b, X, Z, r, g + .5, 5, { a0: -1.9 + turn, a1: 1.9 + turn }); return [X, Z, r, g];
});

const L = ([x, z]) => toLocal(x, z, RY), ring = ([X, Z, r], a0, a1) => Array.from({ length: 7 }, (_, i) => { const a = a0 + (a1 - a0) * i / 6; return [X + Math.cos(a) * (r + 1.8), Z + Math.sin(a) * (r + 1.8)]; });
const quad = (o, y) => { const X = o.w / 2 * .99, f = o.front ?? 0, P = (x, z) => { let r; const s = { rng: b.rng, buckets: [], pushTri: (_, p) => { r = p; }, pushQuad() {} }; turned(s, ...L(o.line[0]), o.line[1] - RY).pushTri(0, [o.cx + x, 0, z], [0, 0, 0], [0, 0, 0], 0); return [r[0], r[2]]; }; return { pts: [P(-X, f - o.depth), P(X, f - o.depth), P(X, f), P(-X, f)], h: y }; };
const lineOf = ([p, q]) => [[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], Math.atan2(-(q[1] - p[1]), q[0] - p[0])];
const coll = [[NORTH, north], [MIDDLE, middle], [SOUTH, south]].flatMap(([line, B]) => B.map(o => quad({ ...o, line: lineOf(line) }, o.top)));

await publish(b, {
  id: 'gwangju-chosun-university-hall', record: '79-0000940000000-24', name: '광주 조선대학교 본관', en: 'Chosun University Main Hall', gu: '광주 동구', enGu: 'Dong-gu, Gwangju',
  ...placeAt(POINT, RY, [0, 0]), near: 1800, maxTris: 18000,
  footprint: [...ring(towers[0], Math.PI / 2, Math.PI * 1.5), ...[[1.5, -156], [2, -98], [6, -30], [14, -12], [27, 94], [38, 93], [48, 150]].map(L), ...ring(towers[1], -Math.PI / 2, Math.PI / 2), ...[[8, 100], [-4, 27], [-13, 27], [-13.5, -26], [-37, -102], [-43.5, -130]].map(L)],
  coll: [...coll, ...towers.map(([X, Z, r, g]) => ({ pts: Array.from({ length: 10 }, (_, i) => [X + (r + .6) * Math.cos(i * Math.PI / 5), Z + (r + .6) * Math.sin(i * Math.PI / 5)]), h: g + 17 }))],
  documented: 'Main hall of the first private university founded by citizens. Begun in 1947 with five gables, finished in 1954, extended several times to about 370 m and nineteen gabled roofs, six storeys.',
  estimated: 'the order and the widths of the gables (two high ones at each end, five low ones in each wing, five in the middle), heights, windows, the rear, the steps down the hill, which follow the elevation data.',
});
