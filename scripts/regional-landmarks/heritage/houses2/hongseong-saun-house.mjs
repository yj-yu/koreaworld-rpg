// Saun house at Jangok, Hongseong: a clan house of the middle of the 19th century below a hill of pines, facing south.
// Documented: gate range of 6 bays with a raised gate, guest quarters of 5 bays behind it (small room, hall, large room of two bays, kitchen),
// middle gate at their end, women's quarters on an L plan with a kitchen of two bays reaching forward, store range along the east side of the
// court, inner guest quarters of 4 bays east of it with their own wall and gate, a pond with a rock island and willows before the house.
// From photographs: field stones in white mortar below the kitchen windows, white leaves beside the doors, two steps of dark stone under
// the house, broad stone steps to the middle gate, white mortar at the eave tiles, clipped shrubs.
import { willow } from '../stations/parts-willow.mjs';
import { pond } from '../pavilions/parts-pond.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { base, compound, flight, publish, sideGate, yardWall, C } from './parts-site.mjs';
import { wing } from './parts-wing.mjs';
import { palette, pebbles } from './parts-fills.mjs';
import { gateRange } from './parts-gate.mjs';

const at = { lat: 36.498106, lon: 126.743278, ry: 0 }, hp = Math.PI / 2;
const s = compound({ ...at, seed: 198, wood: 'dark', tint: { timber: '#66503d', timberDark: '#43342a', board: '#6d563f', red: '#7d6147', green: '#7d6147' } }), { k } = s;
const WHITE = '#eceae2', zone = WHITE, q = palette({ wood: '#57442f', white: WHITE, dark: '#5a4634', board: '#6d563f' }), over = WHITE;
const eared = o => q.door({ w: 1.15, h: 1.55, sill: 0.1, ear: 0.45, cols: 6, rows: 4, ...o });
/** Bay of a kitchen: stones in mortar below, a board window with white leaves above. */
const kitchen = (f, a, b, y, t) => { q.bare({ rails: [0.42] })(f, a, b, y, t); pebbles(f, a, b, y, y + (t - y) * 0.4, { step: 0.46 }); q.door({ w: 0.95, h: 0.85, sill: (t - y) * 0.5, ear: 0.5, cols: 4, rows: 2 })(f.at(0, 0.02), a, b, y, t); };

// ---- guest quarters with the middle gate at their right end ----------------------------------------------------------
const gx = -8, Y = 0.8, stone = { hex: '#77736b', size: 1.3, row: 0.38, amt: 0.3, joint: '#4f4b45' };
const guest = wing(s, { x: gx, z: -0.2, y: Y, up: 0.5, H: 2.75, zone, bx: Array(5).fill(2.6), bz: [2.6, 1.4], over: 1.1, rise: 2.2, mortar: 's', look: { lift: 0.48, course: 0.74, rafters: 1.1, gable: '#8a7460' }, porch: { s: [0, 3] },
  s: [eared(), q.door({ w: 2, h: 1.75, cols: 12, rows: 5 }), eared({ lit: true }), eared(), kitchen], e: [kitchen, (f, a, b, y, t) => { q.bare({ rails: [0.42] })(f, a, b, y, t); pebbles(f, a, b, y, y + (t - y) * 0.4, { step: 0.46 }); }], n: [q.board({ over }), q.window({}), q.door({ w: 2, h: 1.6, cols: 8, lit: true }), q.bare(), q.bare()], w: [q.window({}), null] });
signboard(guest.f, 0, guest.floor + 1.98, guest.Z - 1.3, { w: 1.1, h: 0.34, n: 3, ground: '#4a382b' });
const gate = wing(s, { x: 0.05, z: -0.6, y: 0.7, up: 0.02, H: 2.4, B: 0.14, zone, bx: [2.8], bz: [2.4], ends: ['joint', 'joint'], out: [2, 2.2], over: 0.95, rise: 1.3, r: 0.15, spare: true, solid: false, into: [guest] });
for (const t of [1, -1]) { const g = k.at(0.05 + t * 1.25, -0.4, t > 0 ? Math.PI + 1.35 : -1.35); g.box(0, 1.15, 0.8, 2.7, -0.04, 0.04, C.board, { skip: 'b', amt: 0.1 }); }

// ---- store range along the court, women's quarters on an L plan ------------------------------------------------------
const store = wing(s, { x: 2.9, z: -5.4, turn: -hp, y: 0.45, up: 0.05, H: 2.4, zone, bx: Array(5).fill(2.4), bz: [2.7], ends: ['gable', 'gable'], out: [0.7, 0.7], over: 0.95, rise: 1.55, spare: true, s: [q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.board({ door: true, over }), q.window({}), q.board({ door: true, over })], n: [q.plain(), q.bare({ high: true })], e: [q.plain()], w: [q.plain()] });
const back = wing(s, { x: -8.7, z: -13.4, y: 0.75, up: 0.5, H: 2.7, zone, bx: [2.4, 2.4, 2.5, 2.5, 2.4, 2.4, 1.2], bz: [3, 1.3], over: 1.05, rise: 2.2, spare: true, look: { lift: 0.44, course: 0.9 }, porch: { s: [2, 5] },
  s: [null, null, q.leaves(), q.leaves(), eared({ lit: true }), eared(), q.board({ over })], n: [q.bare(), q.bare(), q.board({ over })], e: [q.window({ w: 0.9, h: 1.3, sill: 0.5 }), q.plain()], w: [q.window({}), q.bare()] });
wing(s, { x: -14.6, z: -8.35, turn: hp, y: 0.5, up: 0.05, H: 2.65, zone, bx: [2.9, 2.9], bz: [4], ends: ['hip', 'joint'], out: [1, 2.6], over: 1, rise: 1.95, spare: true, into: [back], s: [q.board({ door: true, vent: 0.25, over }), kitchen], n: [q.plain(), q.bare({ high: true })], w: [q.plain({ split: 3 })] });
base(s, k, gx - 7.2, gx + 6.6, -2.9, 2.6, Y, { faces: 'swe', ...stone }); base(s, k, gx - 7.4, gx + 6.8, 2.6, 3.2, 0.34, { faces: 'swe', ...stone });
base(s, k, gx + 6.6, 1.5, -2.9, 0.9, 0.7, { faces: 's', ...stone }); flight(s, k.at(0.05, 0.9), 2.8, 0.7, 0, { rise: 0.175, tread: 0.42, hex: '#8a857b' });
base(s, k, 1.5, 4.9, -11.9, 1, 0.45, { faces: 'se', size: 2 }); base(s, k, -12.4, 0.2, -16.4, -10.1, 0.75, { faces: 'se', ...stone }); base(s, k, -17.2, -12.4, -16.4, -4.8, 0.5, { faces: 'se', ...stone });

// ---- inner guest quarters in their own wall --------------------------------------------------------------------------
const nx = 14; wing(s, { x: nx, z: -8.2, y: 0.6, up: 0.5, H: 2.65, zone, bx: Array(4).fill(2.5), bz: [2.6, 1.3], over: 1.05, rise: 2.1, spare: true, look: { course: 0.95, lift: 0.42 }, porch: { s: [0, 2] }, s: [q.door({ w: 2, h: 1.7, cols: 8 }), eared(), eared({ lit: true }), (f, a, b, y, t) => { q.plain({ rails: [0.42] })(f, a, b, y, t); q.board()(f.at(0, 0.03), a + 0.6, b - 0.1, y + 0.08, y + 1); }], n: [q.bare(), q.window({})], e: [q.board({ door: true, over }), q.plain()], w: [q.window({}), null] });
base(s, k, nx - 5.8, nx + 5.8, -10.8, -5.6, 0.6, { faces: 'swe', ...stone, size: 1.4 }); flight(s, k.at(nx, -5.6), 1.5, 0.6, 0);
const wall = { h: 1.55, body: '#d8d0bf', stone: '#8a8377', front: -1, coarse: 3, courses: 0 };
yardWall(s, [[5, 0.4], [6.4, 0.4]], wall); yardWall(s, [[6.4, 0.4], [6.4, 2.6], [12.6, 2.6]], { ...wall, coarse: 2.6, courses: 1, front: 1 }); sideGate(s, 13.7, 2.6, 0, 0, { w: 1.7 }); yardWall(s, [[14.8, 2.6], [21, 2.6]], { ...wall, coarse: 2.6, courses: 1, front: 1 }); yardWall(s, [[21, 2.6], [21, -13.6], [5.4, -13.6]], { ...wall, coarse: 7 });

// ---- gate range, wall round the yards, pond with its island ----------------------------------------------------------
gateRange(s, { x: -5.6, z: 13.4, gate: 2.6, y: 0.2, H: 2.4, tall: 1, white: WHITE, left: [2.5, 2.5, 2.5], right: [2.5, 2.5], front: { l: [q.bare({ rails: [0.45] }), q.bare({ rails: [0.45], high: true }), q.bare({ rails: [0.45] })], r: [q.bare({ rails: [0.45], high: true }), q.bare({ rails: [0.45] })] }, rear: { l: [q.door({ lit: true }), q.board({ door: true, over })], r: [q.board({ door: true, over }), q.board({ vent: 0.35, over }), q.bare()] } });
yardWall(s, [[-14.5, 13.4], [-18, 13.4], [-18, -17.6], [5.4, -17.6], [5.4, -12]], { ...wall, coarse: 10 }); yardWall(s, [[0.8, 13.4], [6.4, 13.4], [6.4, 2.9]], { ...wall, courses: 1, front: 1 });
pond(k, [[2, 19], [15, 19], [15, 26], [2, 26]], { water: 0.1, leaves: 8, size: 2 }); s.block(k, 1.4, 15.6, 18.4, 26.6, 0.38);
k.cyl(8.6, 22.4, -0.5, 0.45, 1.7, 1.4, 9, '#7d7a63', { cap: true }); for (const [x, z, h, w] of [[8.2, 22.2, 1.5, 0.5], [9.2, 22.8, 1, 0.45], [8.9, 21.8, 0.8, 0.5]]) k.cyl(x, z, 0.3, h, w, w * 0.35, 5, '#8f8b82', { cap: true, low: 0.7 });
willow(k, 17, 24.6, 0, 6.4, 2.4, { curtains: 20 }); oldTree(k, -16, 7.6, 0, { h: 7, r: 2.3, girth: 0.26, seed: 2 });
for (const [x, z, r] of [[-1.9, 4.2, 0.75], [2.6, 2.2, 0.7], [-10.6, -8.4, 0.8], [19, -4.6, 0.8]]) bush(k, x, z, 0, r, { seed: x + 50, h: r * 0.75 });

await publish(k, {
  id: 'hongseong-saun-house', name: '홍성 사운고택', en: 'Saun House, Hongseong', gu: '홍성', enGu: 'Hongseong', ...at, code: '18-0001980000000-34', level: 48.8,
  footprint: [[-18.4, -18], [5.8, -18], [5.8, -14], [21.4, -14], [21.4, 3], [18.6, 27], [0.6, 27], [0.6, 15.4], [-18.4, 15.4]], coll: s.coll,
  notes: {
    documented: 'south facing house of the 19th century, gate range in one line with a raised gate, guest quarters in one line with the middle gate at one end, women\'s quarters on an L plan, store range along the east side of the court, inner guest quarters beyond it with their own wall and gate, pond with willows. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0064181) adds 6, 5 and 4 bays, the order of the rooms, square posts, the projecting kitchen of two bays and the rock island. The middle gate stands on the right as seen from the front, as in the photographs.',
    seen: 'field stones in white mortar under the kitchen windows, white leaves beside the doors, dark stone base in two steps, steps to the middle gate, mortar at the eave tiles, clipped shrubs, the inner guest quarters with a white kitchen bay.',
    estimated: 'the map has no outline: position round the official point, all bay widths, heights and distances, shape and size of the pond and the line of the walls. The strokes on the name board only suggest writing.', left: 'the pine wood around the house and the small opening between the inner guest quarters and the court.',
  },
});
