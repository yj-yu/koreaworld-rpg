// Kim Myeong-gwan house at Ogong-ri, Jeongeup, 1784: a large house of the Joseon period kept almost as it was built.
// Documented: outer range with the gate, yard, guest quarters reached by a side gate, inner range on a U plan with the middle gate in its
// centre, women's quarters on a U plan facing it, left and right alike, with a kitchen in the front of each arm, a separate house west of
// them, a small shrine at the back in its own wall, a long narrow pond before the gate, cottages for servants outside the walls.
// From photographs: thatched cottage with a floor along its front, dark timber with white and ochre plaster, flagged edges of the paths
// behind the gate, a wall of stones and earth, tall trees before the house.
// Mapped: a building of 14.5 by 7.4 m near the official point has the size of the guest quarters and gives place and heading (south east).
import { pond } from '../pavilions/parts-pond.mjs';
import { base, compound, publish, sideGate, yardWall } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette } from './parts-fills.mjs';
import { gateRange } from './parts-gate.mjs';
import { tree } from './parts-garden.mjs';
import { cottage } from './parts-thatch.mjs';

const at = { lat: 35.616204, lon: 127.019938, ry: 0.86 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 26, wood: 'dark', tint: { timber: '#574434', timberDark: '#3a2d23', board: '#5b4736' } }), { k } = s;
const WHITE = '#e6e1d4', OCHRE = '#d2ae72', zone = WHITE, over = WHITE, q = palette({ wood: '#48392c', white: WHITE, dark: '#3e3127' }), o = palette({ wood: '#54422f', white: OCHRE, dark: '#3e3127' });
const slats = u => q.door({ w: 1.7, h: 1.8, cols: 4, rows: 4, ...u });

// ---- guest quarters on their mapped place, the hall on the left, rooms on the right ----------------------------------
const gx = 14.7, gz = 15.2, Y = 0.55, guest = wing(s, { x: gx, z: gz, y: Y, up: 0.5, H: 2.9, zone, bx: Array(5).fill(2.42), bz: [1.3, 2.8, 1.4], over: 1.15, rise: 2.4, spare: true, look: { lift: 0.5, course: 0.85, rafters: 0.9 }, porch: { s: [0, 4] },
  s: [slats(), slats(), q.door({ kind: 'fret', w: 1.4, h: 1.65, lit: true }), q.door({ kind: 'fret', w: 1.4, h: 1.65 }), q.door({ w: 1.1 })], n: [q.bare(), q.window({}), q.bare(), q.bare(), q.bare()], w: [q.leaves(), q.leaves(), null], e: [q.plain(), q.window({}), null] });
base(s, k, gx - 7, gx + 7, gz - 3.4, gz + 3.7, Y, { faces: 'swe', size: 2, row: 0.28, hex: '#a29a8c' });

// ---- inner range on a U plan, the middle gate on the axis of the outer one -------------------------------------------
const ax = -6, B = 2.36, bar = wing(s, { x: ax, z: 9.3, y: 0.3, up: 0.05, H: 2.5, zone, bx: Array(9).fill(B), bz: [2.6], ends: ['gable', 'gable'], out: [0.8, 0.8], over: 1, rise: 1.6, spare: true, look: { course: 1.1, rear: 1.8 }, solid: false, s: [q.bare(), q.board({ over }), q.bare({ high: true }), q.bare(), null, q.board({ vent: 0.3, over }), q.bare({ high: true }), q.board({ over }), q.bare()], n: [q.bare(), q.board({ door: true, over }), q.board({ door: true, over }), q.board({ vent: 0.3, over }), null, q.door({ lit: true }), q.door(), q.board({ door: true, over }), q.bare()] });
for (const t of [1, -1]) {
  s.block(bar.f, t > 0 ? B / 2 : -4.5 * B, t > 0 ? 4.5 * B : -B / 2, -1.3, 1.3, 3); q.plain()(k.at(ax + t * B / 2, 9.3, -t * hp), -1.3, 1.3, 0.3, 2.5);
  const g = k.at(ax + t * (B / 2 - 0.12), 10, t > 0 ? Math.PI + 1.4 : -1.4); g.box(0, 1.02, 0.42, 2.45, -0.04, 0.04, '#5a4535', { skip: 'b', amt: 0.1 });
  const stores = [q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.board({ door: true, over })];
  wing(s, { x: ax + t * (4.5 * B - 1.3), z: 4.1, turn: -t * hp, y: 0.3, up: 0.05, H: 2.5, zone, bx: Array(3).fill(2.6), bz: [2.6], ends: t > 0 ? ['gable', 'joint'] : ['joint', 'gable'], out: t > 0 ? [0.7, 1.8] : [1.8, 0.7], over: 1, rise: 1.6, spare: true, look: { course: 1.3, rear: 2.6 }, into: [bar], s: stores, n: [q.bare(), q.bare({ high: true })], [t > 0 ? 'w' : 'e']: [q.plain()] });
  base(s, k, ...(t > 0 ? [ax + 4.5 * B - 3.4, ax + 4.5 * B + 0.8] : [ax - 4.5 * B - 0.8, ax - 4.5 * B + 3.4]), -0.6, 8, 0.3, { faces: t > 0 ? 'w' : 'e', size: 2.2 });
}
base(s, k, ax - 4.5 * B - 0.8, ax + 4.5 * B + 0.8, 7.4, 11.4, 0.3, { faces: 's', size: 2.2 });

// ---- women's quarters, left and right alike ---------------------------------------------------------------------------
const body = wing(s, { x: ax, z: -14.2, y: 0.5, up: 0.5, H: 2.75, zone, bx: [2.9, 2.9, 2.85, 2.85, 2.85, 2.9, 2.9], bz: [2.8, 1.4], over: 1.1, rise: 2.2, spare: true, look: { split: 0.75, lift: 0.42, course: 1.1, rear: 1.9 }, porch: { s: [1, 5] }, s: [null, slats({ w: 1.3, h: 1.65, lit: true }), q.leaves(), q.leaves(), q.leaves(), slats({ w: 1.3, h: 1.65 }), null], n: [q.bare()], e: [q.window({}), q.bare()], w: [q.bare(), q.window({})] });
for (const t of [1, -1]) {
  const kitchen = [q.window({ lit: t < 0 }), q.board({ door: true, vent: 0.25, over }), q.board({ vent: 0.3, over })];
  wing(s, { x: ax + t * 7.95, z: -8.35, turn: -t * hp, y: 0.45, up: 0.05, H: 2.75, zone, bx: Array(3).fill(2.5), bz: [4.2], ends: t > 0 ? ['joint', 'hip'] : ['hip', 'joint'], out: t > 0 ? [2.8, 1.05] : [1.05, 2.8], over: 1.05, rise: 2, spare: true, into: [body], look: { lift: 0.42, split: 0.5, gable: WHITE, course: 1.25 }, s: t > 0 ? kitchen : [...kitchen].reverse(), n: [q.window({}), q.bare(), q.bare({ high: true })], [t > 0 ? 'e' : 'w']: [q.plain({ split: 3, high: true, rails: [0.3, 0.58] })] });
  base(s, k, ...(t > 0 ? [ax + 5, ax + 10.9] : [ax - 10.9, ax - 5]), -12, -3.8, 0.45, { faces: t > 0 ? 'sw' : 'se', size: 2.2 });
}
base(s, k, ax - 11, ax + 11, -17.1, -11.4, 0.5, { faces: 's', size: 2.2 });

// ---- separate house in the west, shrine at the back -------------------------------------------------------------------
wing(s, { x: -25.8, z: -2.4, y: 0.4, up: 0.5, H: 2.65, zone, bx: Array(6).fill(2.3), bz: [1.2, 2.6, 1.3], over: 1.05, rise: 2.2, spare: true, look: { lift: 0.42, course: 1.1, rear: 2 }, porch: { s: [1, 4] }, s: [q.board({ door: true, over }), slats({ w: 1.3, h: 1.6, lit: true }), q.leaves(), slats({ w: 1.3, h: 1.6 }), q.leaves(), q.window({})], n: [q.bare()], e: [q.bare(), q.window({}), q.bare()], w: [q.bare(), q.bare(), q.bare()] });
base(s, k, -33.6, -18, -5.6, 1, 0.4, { faces: 'swe', size: 2.2 });
const px = 19.4, pz = -14.4; wing(s, { x: px, z: pz, y: 0.4, up: 0.2, H: 2.4, zone, bx: [2.9], bz: [2.4, 1.2], ends: ['gable', 'gable'], out: [0.8, 0.8], over: 0.95, rise: 1.7, spare: true, look: { rear: 2.4 }, porch: { s: [0, 0] }, s: [q.board({ door: true })], n: [q.bare()], e: [q.bare(), null], w: [null, q.bare()] }); base(s, k, px - 2.3, px + 2.3, pz - 2.4, pz + 2.5, 0.4, { faces: 'sew', size: 1.4 });

// ---- gate range, side gate to the yard of the guests, walls, cottage, pond, trees --------------------------------------
gateRange(s, { x: ax, z: 30.6, gate: 2.7, y: 0.2, H: 2.4, tall: 1, white: WHITE, left: [2.5, 2.5, 2.5], right: Array(5).fill(2.7), front: { l: [q.bare({ rails: [0.5] })], r: [q.bare({ rails: [0.5] })] }, rear: { l: [q.board({ door: true, over }), q.leaves(), q.door({ lit: true })], r: [q.board({ door: true, over }), q.bare(), q.board({ vent: 0.35, over }), q.board({ door: true, over }), q.bare()] }, look: { course: 1.05, rear: 2.6 } });
const wall = { h: 1.7, body: '#b79a6c', stone: '#8f8575', coarse: 4, courses: 1, front: -1 }, far = { ...wall, coarse: 14, courses: 0 };
yardWall(s, [[23.8, 30.6], [ax + 15.2, 30.6]], wall); yardWall(s, [[ax - 9, 30.6], [-21, 30.6]], wall); yardWall(s, [[-21, 30.6], [-21, 6.4], [-35, 6.4], [-35, -18.6], [23.8, -18.6], [23.8, 30.6]], far);
yardWall(s, [[5.8, 10.4], [5.8, 21.4]], far); sideGate(s, 5.8, 22.6, -hp, 0, { w: 1.7 }); yardWall(s, [[5.8, 23.8], [5.8, 29.3]], far);
yardWall(s, [[15.4, -18.3], [15.4, -10.2], [18.4, -10.2]], { ...far, h: 1.5 }); sideGate(s, 19.4, -10.2, 0, 0, { w: 1.5 }); yardWall(s, [[20.4, -10.2], [23.5, -10.2]], { ...far, h: 1.5 });
for (const t of [1, -1]) k.box(ax + t * 1.9 - 0.3, ax + t * 1.9 + 0.3, -0.5, 0.12, 12, 28.6, '#a39c8f', { amt: 0.14 });
cottage(s, { x: -27.4, z: 20, turn: 0.35, bx: [2.1, 2.2, 2.1], zone: OCHRE, front: [o.plain({ rails: [0.45] }), o.window({ w: 0.9, h: 1.25, sill: 0.45, lit: true }), o.window({ w: 0.9, h: 1.25, sill: 0.45 })], rear: [o.bare({ rails: [0.45] }), o.bare({ rails: [0.45], high: true })], ends: [o.plain({ rails: [0.45] })] });
pond(k, [[-15, 37.6], [4, 37.6], [4, 41], [-15, 41]], { water: 0.08, rim: 0.3, leaves: 5, size: 4 }); s.block(k, -15.5, 4.5, 37.1, 41.5, 0.3);
tree(k, -20.4, 36.4, 9, 2.9);

await publish(k, {
  id: 'jeongeup-kimmyeonggwan-house', name: '정읍 김명관 고택', en: 'Kim Myeong-gwan House, Jeongeup', gu: '정읍', enGu: 'Jeongeup', ...at, code: '18-0000260000000-35', level: 44.9,
  footprint: [[-35.4, -19], [24.2, -19], [24.2, 32], [15, 32], [15, 42], [-23.6, 42], [-23.6, 32], [-32.6, 25.4], [-32.6, 7], [-35.4, 7]], coll: s.coll,
  notes: {
    documented: 'built in 1784; outer range with the gate, side gate to the guest quarters, inner range on a U plan, women\'s quarters on a U plan that are the same on both sides with kitchens in the arms, separate house south west of them. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0050727) adds the bays (5 by 3 for the guest quarters, 6 by 3 for the separate house), stores of 3 bays in the arms of the inner range, the middle gate in its centre, hip and gable roofs over the arms and hipped ones behind, a small building with its own wall at the back, the long narrow pond, servants\' houses outside. Travel texts of the province give the south eastern front.',
    seen: 'thatched cottage with a floor along its front and ochre plaster, dark timber with white plaster, wall of stones and earth, paths with stone edges behind the gate, a tall tree before the wall.',
    estimated: 'the guest quarters are set on a mapped building of their size near the official point, all other houses are placed from the text; number of bays of the outer range, all widths and heights, distances, line of the walls, size of the pond, place of the cottage.', left: 'the angled ends of the outer range, the kitchen and corner bedroom of the guest quarters, the second of the cottages and the trees that hide most of the wall.',
  },
});
