// Iltu old house in Gaepyeong village, Hamyang. Published (encykorea.aks.ac.kr E0062205, dapsa.kr p=23095):
// raised gate with a row of honour plaques and rooms on both sides; to its north-east the L-shaped men's
// hall on a high stone base with a raised pavilion room thrust forward, corner props and a rock garden;
// a one-bay gate and a middle gate lead to the straight eight-bay women's house, a three-bay lower house
// on its left; storehouse, shrine and an inner men's house of four bays behind.
// All houses, the gate range on the lane and the walls stand where aerial views show their roofs (viewed
// only) and on their OpenStreetMap outlines (ODbL). Estimated: all heights, bay widths, which side the
// halls face, doors, and the use of the side houses.
// Local frame: x to the east end, z to the front (south); y = 0 at 171.9 m.
import { createLeveled, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, steps, tone, masonry, outEdges, body } from './hanok.mjs';
import { place, tileWall, wing, room, board, heights, line } from './parts.mjs';
import { shed } from './light.mjs';
import { pavilionRoom } from './hall.mjs';
import { gateRange, yardGate, jars, gardenRock } from './gate.mjs';

export const RY = -.196;
export const GATE = { x: 25.1, z: 21, ry: 1.06 };
export const ground = heights(-36, -36, 8, [
  [2.3, 2.1, 2, 1.5, .9, .4, .1, -.3, -1.1, -2.2], [2.2, 2, 1.7, 1.1, .4, .2, .1, -.2, -.8, -1.7], [2.3, 1.8, 1.2, .6, .1, 0, 0, 0, -.2, -1], [2.3, 1.4, .7, .3, .1, 0, .1, .3, .4, 0], [2.2, 1.1, .4, .1, 0, .2, .4, .7, 1, .8],
  [2.1, 1.2, .5, .1, -.1, .1, .6, 1.1, 1.3, 1.1], [1.8, 1.2, .6, .3, 0, .1, .6, 1.1, 1.4, 1.2], [1.4, .8, .4, .2, .2, .1, .3, .8, 1.1, .9], [1.1, .5, 0, -.1, -.3, -.4, -.2, .3, .5, .4], [.9, .6, 0, -.4, -.8, -.9, -.8, -.3, -.1, -.3], [1, .8, .2, -.4, -.7, -.8, -.9, -.8, -.7, -.9]]);
const blocks = [];
/** Blocking outlines in world axes, filled by build(). */
export const COLL = blocks;
const turn = (a, x, z) => ([u, v]) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)];
/** Side house: light range at a place, noted as an obstacle. */
function house(L, x, z, ry, o) {
  place(L, { x, z, ry }, () => shed(L, { gap: 2.2, ...o })); hit(x, z, ry, o.w / 2 + .3, o.z / 2 + .4, o.y + (o.h ?? 2.35) + 1.2);
}
function hit(x, z, ry, X, Z, h) { const p = turn(ry, x, z), q = turn(RY, 0, 0); blocks.push({ pts: [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(v => q(p(v)).map(c => +c.toFixed(2))), h: +h.toFixed(1) }); }
export function build() {
  blocks.length = 0;
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 5 }), { b, d } = L, W = tone(C.wood, .94);
  place(L, { ry: RY }, () => {
    // Women's house: eight bays in one straight range, facing south.
    place(L, { x: -6.75, z: 2.35 }, () => { const y = 1.15; room(L, { bays: 8, w: 18.8, z: 4.6, y, h: 2.65, r: .15, deep: -1, out: [.4, .8], sides: { front: ['plank', 'door', 'door', 'open', 'open', 'door', 'door', 'window'], back: ['plaster', 'window', 'plaster', 'plank', 'plank', 'plaster', 'window', 'plaster'], left: 'plaster', right: 'window' }, opt: { bars: 3, lit: true } });
      for (const x of [-2.35, 2.35]) b.pushQuad(0, [x, y, -2.3], [x, y, 2.3], [x, y + 2.4, 2.3], [x, y + 2.4, -2.3], C.plaster, [1, 0, 0]);
      wing(L, 10.25, 3.3, y + 2.6, 2.25, { kind: 'paljak', nu: 4, wx: 9.4, wz: 2.35, g: .42, gap: 1.45, lift: .3 }); for (const x of [-4.7, 5]) steps(b, x - .8, x + .8, 3.12, 4, .05, y - .3, 2, 0x9d9587); });
    // Men's hall, facing east on a high base, its pavilion room thrust forward at the north end.
    place(L, { x: 9.15, z: 7, ry: Math.PI / 2 }, () => {
      const y = 2.75, x0 = 7.7, base = y - .5; outEdges(-8, 8, -3, 3.1).forEach((e, i) => { if (i === 0 || i === 3) masonry(b, e, { y0: .5, y1: base - .16, course: .62, len: 1.9, seed: 21 + i, hex: 0xa39b8c }); else e.quad(b, 0, e.len, .5, base - .16, 0, 0x968e80); e.quad(b, 0, e.len, -1.2, .5, 0, 0x8d8678); e.bar(b, -.06, e.len + .06, base - .16, base, -.4, .06, 0xb0a99b); });
      b.pushQuad(0, [-7.8, base - .01, -2.8], [-7.8, base - .01, 2.9], [7.8, base - .01, 2.9], [7.8, base - .01, -2.8], 0xb0a48c, [0, 1, 0]);
      const xs = line(6, x0 * 2), f = { round: 4, lite: true, wood: W, base: .02, head: .26 };
      addBox(b, -x0, x0, y - .2, y, -2.45, 2.4, W, 0, { bottom: true });
      body(L, { xs, zs: [-2.45, 1.15], y0: y, y1: y + 2.6, r: .14, ...f, sides: { front: ['door', 'open', 'open', 'door', 'door', 'door'], back: ['window', 'plank', 'plank', 'plaster', 'window', 'plaster'], left: 'plaster', right: 'window' }, opt: { bars: 3, lit: true } });
      b.pushQuad(0, [xs[1], y, -2.4], [xs[1], y, 1.1], [xs[1], y + 2.4, 1.1], [xs[1], y + 2.4, -2.4], C.plaster, [1, 0, 0]); b.pushQuad(0, [xs[3], y, -2.4], [xs[3], y, 1.1], [xs[3], y + 2.4, 1.1], [xs[3], y + 2.4, -2.4], C.plaster, [1, 0, 0]);
      for (const x of xs.slice(0, 5)) { addPolyFrustum(b, { cx: x, cz: 2.3, y0: base, y1: y + 2.6, r0: .15, r1: .14, sides: 5, hex: W, capTop: false }); addPolyFrustum(d, { cx: x, cz: 2.3, y0: base - .02, y1: base + .2, r0: .3, r1: .24, sides: 6, hex: C.granite }); }
      addBox(b, -x0 - .1, 2.7, y + 2.32, y + 2.6, 2.2, 2.4, W, 0, { bottom: true });
      wing(L, 8.85, 3.6, y + 2.5, 2.35, { kind: 'paljak', nu: 4, wx: x0, wz: 2.45, g: .44, gap: 1.45, lift: .34, ridgeLift: .18, rafters: 1.7 }); board(L, -2.6, y + 2.1, 1.3, 1.5, .5);
      steps(b, -4.2, -2.4, 3.14, 5.3, .75, base, 5, 0xa59d8e); addBox(b, -4, -2.6, base, base + .25, 2.5, 2.95, 0x958d7f);
      place(L, { x: 5.35, z: 4.1 }, () => pavilionRoom(L, { y, gap: 1.4 }));
    });
    hit(-6.75, 2.35, 0, 9.8, 2.8, 5.8); hit(9.15, 7, Math.PI / 2, 8, 3, 6.6); hit(13.25, 1.65, 0, 1.6, 2.6, 6.6);
    // West wing, lower range and middle range close the women's court on the west and south.
    house(L, -16.3, 9, Math.PI / 2, { bays: 3, w: 9.4, z: 4.2, y: 1.1, deep: -1, over: 1, side: .7, out: [.3, .7], front: ['door', 'plank', 'door'], back: ['plaster', 'window'] });
    house(L, -10.9, 16.3, Math.PI, { bays: 3, w: 8.6, z: 3.6, y: .95, deep: -1.2, over: .9, front: ['plank', 'door', 'plank'], back: ['plaster', 'window', 'plaster'] });
    house(L, -.6, 13.6, Math.PI, { bays: 4, w: 10.2, z: 3, y: .9, h: 2.3, deep: -1, over: .85, front: ['open', 'door', 'plank', 'door'], back: ['plaster', 'window'] });
    // Two halls behind the women's house.
    house(L, -10.3, -13.2, 0, { bays: 3, w: 8, z: 4.4, y: .95, deep: -1, over: 1, side: .8, front: ['door', 'open', 'door'], back: ['plaster', 'window'] });
    house(L, 3, -13.4, 0, { bays: 4, w: 10.4, z: 5.4, y: 1, h: 2.5, deep: -1.2, over: 1.15, side: .95, front: ['plank', 'door', 'door', 'plank'], back: ['plaster', 'window'] });
    // Long house at the north-east, house below it, low hall with the walled garden, small house by the lane.
    house(L, 17.8, -24.4, Math.PI / 2, { bays: 5, w: 13.6, z: 5, y: .9, h: 2.5, side: .95, over: 1.2, deep: -1.6, out: [.4, .8], front: ['door', 'plank', 'door', 'door', 'plank'], back: ['plaster', 'window'] });
    house(L, 23.7, -11.4, 0, { bays: 5, w: 12.4, z: 4.8, y: 1.05, h: 2.45, deep: -1.8, over: 1.1, side: .8, front: ['door', 'open', 'door', 'door', 'plank'], back: ['plaster', 'window'] });
    house(L, 7.8, 21.5, 0, { bays: 6, w: 15.6, z: 3.1, y: .95, h: 2.2, deep: -1.2, over: .75, front: ['plank', 'plaster', 'plank', 'window'], back: ['door', 'plaster'] });
    house(L, 19.2, 33.4, 0, { bays: 2, w: 4.4, z: 3.4, y: .55, h: 2.2, deep: -1.6, over: .7, front: ['door', 'plank'] });
    // L-shaped storehouse behind the women's court.
    house(L, 3.2, -27.6, 0, { bays: 4, w: 11.6, z: 4.6, y: .6, deep: -1.2, over: 1.05, front: ['plaster', 'plank', 'plank', 'plank'] });
    house(L, .4, -21.8, Math.PI / 2, { bays: 2, w: 5.4, z: 3.9, y: .6, h: 2.25, deep: -1.2, front: ['plank'], ends: [1, 0] });
    // Raised gate in its range along the lane, facing south-east.
    place(L, GATE, () => gateRange(L, { y: 1.35, deep: -1.6, t: 4.1, plaques: 5, sign: false, left: { bays: 2, w: 5.2 }, right: { bays: 2, w: 5.2, front: ['plaster', 'window'] } })); { const p = turn(GATE.ry, GATE.x, GATE.z); for (const k of [-1, 1]) hit(...p([k * 4.4, 0]), GATE.ry, 2.7, 1.6, 4.4); }
    const g = ground;
    // Walls, given in world axes.
    const q = -RY, W2 = pts => pts.map(turn(q, 0, 0)), wall = (pts, seed, h, len) => { tileWall(L, W2(pts), g, { seed, h, len }); pts.slice(1).forEach((b1, i) => { const a = pts[i], l = Math.hypot(b1[0] - a[0], b1[1] - a[1]), n = [-(b1[1] - a[1]) / l * .21, (b1[0] - a[0]) / l * .21]; blocks.push({ pts: [[a[0] + n[0], a[1] + n[1]], [b1[0] + n[0], b1[1] + n[1]], [b1[0] - n[0], b1[1] - n[1]], [a[0] - n[0], a[1] - n[1]]].map(v => v.map(c => +c.toFixed(2))), h: +(Math.max(g(...turn(q, 0, 0)(a)), g(...turn(q, 0, 0)(b1))) + h).toFixed(1) }); }); };
    wall([[-20.6, 18.6], [-21.8, 12], [-21.8, -7], [-15.6, -10], [-14.8, -20.4], [.5, -21]], 1, 1.7, 12); wall([[27.4, -13.8], [35, -11], [34.6, -1], [26.4, 18.6]], 2, 1.7, 11);
    wall([[-8, 20], [-7, 37.4], [9.8, 39.6]], 3, 1.5, 11); wall([[15.6, 34.6], [15.4, 32.6]], 4, 1.5, 7); wall([[-14.4, -9.2], [.2, -5.6]], 6, 1.4, 8);
    place(L, { x: 7.7, z: 17 }, () => yardGate(L, { y: .75 }));
    for (const [x, z, r, h, s] of [[18.4, 4.6, .9, 1.3, 1], [19.5, 5.8, .7, .8, 2], [18, 6.6, .6, .6, 3]]) gardenRock(L, x, z, g(x, z), r, h, s);
    jars(L, -11, -5.2, .3, 4);
    // Flagstones from the gate to the hall steps.
    for (let i = 0; i < 11; i++) { const t = i / 10, x = 22.6 - 7.6 * t, z = 19.4 - 8.4 * t, y = g(x, z) + .1; b.pushQuad(0, [x - .55, y, z - .32], [x - .5, y, z + .34], [x + .52, y, z + .3], [x + .46, y, z - .36], tone(0x9c9587, .94 + .04 * (i % 4)), [0, 1, 0]); }
  });
  return L;
}
