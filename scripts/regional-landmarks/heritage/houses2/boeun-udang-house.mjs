// Udang house at Gaean-ri, Boeun, built from 1919 to 1921 on an island of pines in the stream: a try at a new kind of Korean house.
// Documented: guest quarters facing south and women's quarters west of them facing west, both on an H plan of 8 by 6 bays with a hall of four
// bays in the middle and outer floors in front and behind; bases of three and of two courses of dressed stone, round posts in front, large
// kitchen with a loft; servants' range on a U plan round the women's quarters with a raised gate; shrine to the north in its own wall with a
// house for the rites and a covered way between them; an inner and a wide outer wall.
// From photographs: red brick with pale joints under the floors, railings of fret work, white fret doors, boards with barred slits under
// white panels and small fret windows, clipped trees in a lawn edged with stone.
import { deck, hollow } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { base, compound, flight, publish, sideGate, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { brickBand, bricks, fret, palette } from './parts-fills.mjs';
import { cap } from '../houses/parts-garden-wall.mjs';
import { fretRail } from './parts-fretrail.mjs';
import { gateRange } from './parts-gate.mjs';

const at = { lat: 36.468514, lon: 127.790091, ry: 0 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 134, wood: 'dark', tint: { timber: '#8a6243', timberDark: '#583d2a', board: '#805b3f', red: '#94683f', green: '#94683f', soffit: '#b18c60' } }), { k } = s;
const WHITE = '#e8e5dc', zone = WHITE, over = WHITE, q = palette({ wood: '#6d4d35', white: WHITE, dark: '#5f4531', board: '#85603f' }), white = o => q.door({ kind: 'fret', w: 1.8, h: 1.8, ...o });
/** Kitchen: boards with a barred slit and leaves below, white panels with a small fret window above, for the loft. */
const kitchen = door => (f, a, b, y, t) => { const m = y + (t - y) * 0.62, c = (a + b) / 2; q.board({ door, vent: 0.18 })(f, a, b, y, m); q.bare()(f, a, b, m, t); fret(f, c - 0.34, c + 0.34, m + 0.17, t - 0.06, { rows: 1, wood: '#5f4531' }); };

// ---- a house on an H plan: two arms of 2 by 6 bays, a hall of four bays between them ---------------------------------
const blind = q.bare({ rails: [0.4] }), BRICK = { row: 0.17, len: 1.3 }, A = 2.25, ARM = 6 * A, HALL = 4 * 2.6, ax = HALL / 2 + 2.35;
/** Placed at x, z and turned; y: height of its base, left, right: fillings of the outer sides of the arms from the front to the back. */
function house({ x, z, turn, y, left, right, hall, fine }) {
  const h = k.at(x, z, turn), put = (u, v) => { const p = h.w([u, 0, v]); return { x: p[0], z: p[2] }; }, H = 3, up = 0.65, fl = y + up, look = fine ? { lift: 0.5, course: 0.95, rear: 2, rafters: 0, plain: true } : { lift: 0.45, course: 1.6, rear: 2.8 };
  const arms = [-1, 1].map(t => {
    const outer = t < 0 ? left : right, court = [null, q.door({ w: 1.1, cols: 4, rows: 4 }), null, null, blind, blind], run = t < 0 ? [...outer].reverse() : outer; // the outer side looks left at the left arm
    const w = wing(s, { ...put(t * ax, 0), turn: turn + hp, y, up, H, zone, bx: Array(6).fill(A), bz: [2.35, 2.35], over: 1.25, rise: 2.35, round: true, spare: !fine, look, ...(t < 0 ? { s: court, n: run } : { s: run, n: [...court].reverse() }), w: [null, null], e: [blind] });
    const f = h.at(t * ax, 0), z0 = ARM / 2 - A; // open floor at the front of the arm with a railing round it
    deck(f, [-2.35, 2.35], [z0, ARM / 2 + 0.16], fl, { t: 0.14, gap: 1.2, edges: 's', hex: '#a9825c' }); for (const e of [-1, 1]) (e < 0 ? q.door({ w: 1.5, cols: 4, rows: 4 }) : q.leaves())(f.at(0, z0), e < 0 ? -2.25 : 0.1, e < 0 ? -0.1 : 2.25, fl, fl + 2);
    if (fine) { const r = 2.28, e = ARM / 2 + 0.1; fretRail(f, t < 0 ? [[-r, z0], [-r, e], [r, e]] : [[-r, e], [r, e], [r, z0]], fl, { gap: 1.55 }); } hollow(f, -2.35, 2.35, y, fl, z0 + 0.4);
    for (const [g, half, d] of [[f, 2.35, ARM / 2], [f.at(0, 0, hp), ARM / 2, 2.35], [f.at(0, 0, -hp), ARM / 2, 2.35]]) { const v = g.at(0, d - 0.03); if (!fine) q.bare()(v, -half, half, y, fl - 0.14); else if (d > 3) bricks(v, -half, half, y, fl - 0.14, BRICK); else brickBand(v, -half, half, y, fl - 0.14, { n: 4 }); }
    return w;
  });
  const under = fine ? (f, a, b, p, t) => (f.m[3] ? brickBand(f, a, b, p, t, { n: 4 }) : bricks(f, a, b, p, t, BRICK)) : null, X = HALL / 2;
  wing(s, { ...put(0, 0), turn, y, up, H, zone, bx: Array(4).fill(2.6), bz: [1.35, 3, 1.35], ends: ['joint', 'joint'], out: [2.6, 2.6], over: 1.25, rise: 2.35, round: true, spare: !fine, into: arms, look, porch: { s: [0, 3], n: [0, 3] }, under, s: hall, n: fine ? [q.leaves(), blind, blind, q.leaves()] : [blind] });
  return { h, X, fl };
}
const gx = 13, gz = -1, Y = 1.05, granite = { hex: '#a9a49a', row: 0.35, size: 1.5, amt: 0.1, joint: '#7b766c' };
const guest = house({ x: gx, z: gz, turn: 0, y: Y, fine: true, hall: [white({ fine: 1 }), white({ lit: true }), white({ lit: true }), white({ fine: 1 })], left: [null, q.window({}), blind, q.door({ w: 1.1 }), blind, blind], right: [null, q.door({ w: 1.2, lit: true }), blind, q.window({}), blind, blind] });
for (const t of [-1, 1]) base(s, guest.h, t * ax - 3.35, t * ax + 3.35, -ARM / 2 - 0.9, ARM / 2 + 0.95, Y, { faces: t < 0 ? 'swe' : 'sew', ...granite }); base(s, guest.h, -ax + 3.35, ax - 3.35, -3.9, 3.9, Y, { faces: 's', ...granite });
for (const [u, v] of [[-2.6, 3.9], [2.6, 3.9]]) flight(s, guest.h.at(u, v), 1.7, Y, 0, { rise: 0.35, tread: 0.4, hex: '#b1aca1' }); for (const u of [-2.6, 2.6]) guest.h.box(u - 0.7, u + 0.7, Y - 0.1, Y + 0.32, 3, 3.45, '#b1aca1', { amt: 0.08 });

// ---- women's quarters facing west, servants' range round them with the raised gate ------------------------------------
const wx = -14.5, wz = -2.5, y2 = 0.7, women = house({ x: wx, z: wz, turn: -hp, y: y2, fine: false, hall: [q.door({ lit: true, cols: 4, rows: 4 }), q.leaves(), q.leaves(), q.door({ cols: 4, rows: 4 })], left: [null, q.window({ lit: true }), blind, q.window({}), blind, blind], right: [null, kitchen(true), kitchen(true), blind, blind, blind] });
for (const t of [-1, 1]) base(s, women.h, t * ax - 3.2, t * ax + 3.2, -ARM / 2 - 0.8, ARM / 2 + 0.85, y2, { faces: 's', ...granite, size: 2 }); base(s, women.h, -ax + 3.2, ax - 3.2, -3.7, 3.7, y2, { faces: 's', ...granite, size: 2 }); flight(s, women.h.at(0, 3.7), 2, y2, 0, { rise: 0.23 });
const high = q.bare({ rails: [0.45], high: true }), store = q.board({ door: true, over }), plain = q.bare({ rails: [0.45] }), D = 2.5, rx = -34, north = -20.5, south = 15.5, b = 2.4;
gateRange(s, { x: rx, z: wz, turn: -hp, gate: 2.8, y: 0.2, H: 2.45, D, tall: 1, white: WHITE, left: Array(7).fill(b), right: Array(7).fill(b), ends: ['hip', 'hip'], front: { l: [plain, plain, plain, plain, plain, plain, high], r: [high, plain, plain, plain, plain, plain, plain] }, rear: { l: [plain, plain, plain, q.door({ cols: 4, rows: 3, lit: true }), plain, store, plain], r: [store, plain, plain, plain, plain, plain, plain] }, look: { course: 1.5, rear: 3 } });
for (const [z, t] of [[north, 0], [south, Math.PI]]) wing(s, { x: -21.4, z, turn: t, y: 0.2, up: 0.05, H: 2.45, zone, bx: Array(9).fill(b), bz: [D], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.3, spare: true, look: { lift: 0.2, course: 1.6, rear: 3.4 }, s: [plain, plain, store, plain, plain, plain, q.door({ cols: 4, rows: 3 }), plain, plain], n: [plain], e: [plain], w: [plain] });

// ---- shrine, house for the rites and the covered way between them -----------------------------------------------------
const tx = 15, tz = -21;
wing(s, { x: tx, z: tz, y: 0.7, up: 0.3, H: 2.8, zone, bx: [2.5, 2.7, 2.5], bz: [2.8, 1.5], over: 1.15, rise: 2.3, spare: true, round: true, look: { lift: 0.45, course: 1.2, rear: 2.4 }, porch: { s: [0, 2] }, s: [q.board({ door: true })], n: [q.bare()], e: [q.bare(), null], w: [q.bare(), null] }); base(s, k, tx - 5, tx + 5, tz - 3.2, tz + 3.2, 0.7, { faces: 'swe', ...granite, size: 2 }); flight(s, k.at(tx, tz + 3.2), 2.4, 0.7, 0, { rise: 0.23 });
wing(s, { x: 2.6, z: tz + 0.6, y: 0.35, up: 0.35, H: 2.5, zone, bx: [2.4, 2.4, 2.4], bz: [2.6], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 1, rise: 1.5, spare: true, look: { course: 1.2 }, s: [q.board({ door: true, over }), q.door({ cols: 4, rows: 3 }), q.door({ cols: 4, rows: 3 })], n: [q.bare()], e: [q.bare()], w: [q.bare()] });
{ // the way itself: a tiled cap on four posts over a stone floor
  const f = k.at(8.5, tz + 0.6); for (const x of [-1.8, 1.8]) for (const z of [-0.8, 0.8]) f.box(x - 0.08, x + 0.08, 0, 2.45, z - 0.08, z + 0.08, C.timber, { skip: 'tb' });
  for (const z of [-0.8, 0.8]) f.box(-2.2, 2, 2.25, 2.47, z - 0.08, z + 0.08, C.timber, { skip: 't' }); cap(f, -2.2, 2, 2.47, { t: 1.7, out: 0.4, rise: 0.7, step: 0.8 }); base(s, k, 6.3, 10.3, tz - 0.4, tz + 1.6, 0.34, { faces: 's' });
}

// ---- inner walls with their gates, trees and lawn before the guest quarters -------------------------------------------
const wall = { h: 1.75, body: '#d9d2c2', stone: '#8d867a', coarse: 6, courses: 0, front: -1 }, far = { ...wall, coarse: 14, courses: 0 };
yardWall(s, [[26, 17.6], [2.4, 17.6]], { ...wall, coarse: 4.4, courses: 1 }); sideGate(s, 1.2, 17.6, 0, 0, { w: 1.9, h: 2.5 }); yardWall(s, [[0, 17.6], [-3.4, 17.6]], wall); yardWall(s, [[-3.4, 17.6], [-3.4, 9.2]], far); sideGate(s, -3.4, 8, hp, 0, { w: 1.7 }); yardWall(s, [[-3.4, 6.8], [-3.4, -27]], far);
yardWall(s, [[26, 17.6], [26, -27], [-3.4, -27]], far); yardWall(s, [[-3.4, -12.6], [13.6, -12.6]], far); yardWall(s, [[16.4, -12.6], [26, -12.6]], far); sideGate(s, 15, -12.6, 0, 0, { w: 2.6, h: 2.35 });
yardWall(s, [[-10, north], [-3.4, north]], far); yardWall(s, [[-10, south], [-3.4, south]], far);
for (const [x0, x1, z0, z1] of [[5.6, 20.4, 9, 9.25], [5.6, 20.4, 14.75, 15], [5.35, 5.6, 9, 15], [20.4, 20.65, 9, 15]]) k.box(x0, x1, -0.4, 0.2, z0, z1, '#a29c90', { amt: 0.1 }); k.poly([[5.6, 0.12, 14.75], [20.4, 0.12, 14.75], [20.4, 0.12, 9.25], [5.6, 0.12, 9.25]], '#71823f'); s.block(k, 5.35, 20.65, 9, 15, 0.14);
for (const [x, z, r, h] of [[8.4, 12.6, 0.8, 0.9]]) bush(k, x, z, 0.1, r, { h, seed: x + 80 }); bush(k, 17.6, 12.4, 1.9, 1.2, { h: 0.5, seed: 9, sub: 0 }); k.beam([16.6, -0.2, 12], [17.7, 2.3, 12.4], 0.2, 0.2, '#8a6a50', { ends: '' });

await publish(k, {
  id: 'boeun-udang-house', name: '보은 우당고택', en: 'Udang House, Boeun', gu: '보은', enGu: 'Boeun', ...at, code: '18-0001340000000-33', level: 161.9, reach: 18,
  footprint: [[-37, -22.6], [-3.8, -22.6], [-3.8, -27.4], [26.4, -27.4], [26.4, 18.2], [-37, 18.2]], coll: s.coll,
  notes: {
    documented: 'built from 1919 to 1921; guest quarters facing south and women\'s quarters on their left, both on an H plan with the hall in the middle and outer floors in front and behind, servants\' range on a U plan round the women\'s quarters with gate, rooms and stores, shrine to the north beside a house for the rites with a covered way between them, inner wall. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0023502) adds 8 by 6 bays for both houses, bases of three and two courses, a hall of four bays, the women\'s quarters facing west, hip and gable roofs, a shrine of 3 by 2 bays.',
    seen: 'brick with pale joints under the floors, fret railings and white fret doors of the guest quarters, kitchen boards with barred slits and small fret windows above, lawn with a stone edge and clipped trees, a small tiled gate in the wall.',
    estimated: 'the map has no outline: position round the official point, distances, bays in metres and heights. The servants\' range has 17 bays in front and 9 on each side here (18, 11 and 10 are given), the raised gate stands in its middle, all posts of the open floors are round.', left: 'the wide outer wall that fell in the flood of 1980, the bends at the end of the servants\' range, the pine wood.',
  },
});
