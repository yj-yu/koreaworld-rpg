// Ungang house at Sinji-ri, Cheongdo: two yards side by side, the guest quarters on the line between them.
// Documented: house on the site of an old school, built by Bak Jeong-ju and enlarged by his son; two groups on a square plan left and right of
// the main guest quarters, middle guest quarters with a book room, a small door through the store behind the guest quarters for the women. The
// Encyclopedia of Korean Culture (E0056344) gives guest quarters of 5 bays facing southwest with rooms behind, middle guest quarters of 4 by 2
// bays opposite the gate, inner store of 7 by 2 bays, women's quarters of 7 by 2.5 bays facing northwest, middle gate range, servants' range,
// a store range opposite the guest quarters, a shrine of 3 by 2 bays under a gabled roof in its own wall, a gate range with a raised gate.
// From photographs: fret railing before the guest quarters, doors between panelled boards, a base of squared grey stones, ochre and white
// plaster, smoke holes in the strip below the rooms, bars of fret work over the gate.
// Mapped: outlines of 19.5 by 7.5, 12 by 7 and 13 by 5.5 m and one in the shape of a T that fit women's, middle guest quarters, store and guest quarters.
import { bush } from '../houses/parts-yard.mjs';
import { flowerWall } from '../halls-chungcheong/parts-walls.mjs';
import { vent } from '../gwana-west/parts-base.mjs';
import { compound, publish, sideGate, yardWall, quad } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { fretRail } from '../houses2/parts-fretrail.mjs';
import { gateRange } from '../houses2/parts-gate.mjs';
import { jar, tree } from '../houses2/parts-garden.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { house, hp, store, through } from './parts-house.mjs';

const at = { lat: 35.678468, lon: 128.897053, ry: -2.3562 };
const s = compound({ ...at, seed: 106, wood: 'dark', tint: { timber: '#6a5040', timberDark: '#46342a', board: '#6f5442', red: '#8a6446', greenHi: '#a37a58' } }), { k } = s;
const WHITE = '#e4dfd3', OCHRE = '#d9bd8a', q = palette({ wood: '#553f32', white: WHITE, dark: '#6a4233', board: '#725745' }), o = palette({ wood: '#5b4535', white: OCHRE, dark: '#5f4233', board: '#725745' });
const plain = o.bare({ rails: [0.45] }), white = q.bare({ rails: [0.45] }), rock = { size: 2.1, row: 0.4, hex: '#969488', amt: 0.12, joint: '#5b5850', top: '#b5ab96', step: '#a3a094' };
/** Lattice window over a pale strip with two smoke holes. */
const flue = u => (f, a, b, y, t) => { o.door({ w: 1.25, h: 1.3, sill: 0.62, cols: 6, rows: 4, ...u })(f, a, b, y, t); quad(f, a, b, y, y + 0.42, 0.03, WHITE); for (const e of [0.22, 0.78]) vent(f, a + (b - a) * e, y + 0.2, 0.04); };
/** Doors in the middle of a bay whose sides are closed with panels of boards. */
const panelled = u => (f, a, b, y, t) => { q.leaves({ n: 4 })(f, a, b, y, y + (t - y) * 0.8); quad(f, a, b, y + (t - y) * 0.8, t, 0, WHITE); q.door({ w: (b - a) * 0.48, h: 1.25, sill: 0.42, cols: 4, rows: 3, ...u })(f.at(0, 0.03), a + (b - a) * 0.22, b - (b - a) * 0.22, y, y + (t - y) * 0.8); };

// ---- guest quarters between the yards, facing southwest -------------------------------------------------------------------
const guest = house(s, { x: 12.8, z: 22.7, turn: hp, y: 0.65, up: 0.55, H: 2.85, zone: WHITE, bx: Array(5).fill(2.55), bz: [2.2, 1.6, 1.25], over: 1.1, rise: 2.4, look: { lift: 0.48, course: 0.75, rafters: 0.95 }, porch: { s: [0, 3] }, rock: { ...rock, size: 0.95 }, m: [0.8, 0.8, 1, 0.3], faces: 's', steps: { at: 0, w: 1.6 },
  s: [q.leaves(), q.leaves(), panelled({ lit: true }), panelled(), q.window({ w: 1.1, h: 1, cols: 6 })], n: [white], e: [white, q.window({}), white], w: [q.leaves(), q.leaves(), null] });
fretRail(guest.f, [[-guest.X, guest.Z - 1.2], [-guest.X, guest.Z + 0.08], [1.2, guest.Z + 0.08]], guest.floor, { gap: 1.1, h: 0.5, c: '#6a5040' });

// ---- rooms behind the guest quarters and the store of seven bays that faces the inner yard --------------------------------
const board = q.board({ door: true, over: WHITE }), slit = q.board({ vent: 0.25, over: WHITE }), behind = house(s, { x: -0.1, z: 22.3, turn: Math.PI + 0.1, y: 0.5, up: 0.05, H: 2.6, zone: WHITE, bx: [2.6, ...Array(7).fill(2.45)], bz: [2.3, 2.3], ends: ['joint', 'gable'], out: [3.4, 0.8], over: 1, rise: 2.1, spare: true, into: [guest], look: { course: 1 }, rock, faces: 's', m: [0, 0.7, 0.9, 0.6],
  s: [q.window({ lit: true }), q.board({ door: true }), board, slit, board, slit, board, slit], n: [white, q.window({}), q.board({ over: WHITE }), q.board({ over: WHITE })], w: [], e: [slit, slit] });

// ---- women's quarters: kitchen, main room, hall, small room -----------------------------------------------------------------
const main = house(s, { x: 0, z: 0, y: 0.9, up: 0.55, H: 2.85, zone: WHITE, bx: Array(7).fill(2.48), bz: [2, 2.1, 1.25], over: 1.1, rise: 2.5, look: { lift: 0.48, course: 0.95, rear: 2, rafters: 1.5 }, spare: true, porch: { s: [2, 6] }, rock, faces: 'sw', m: [0.8, 0.8, 1.1, 0.6], steps: { at: 1.2, w: 1.8 },
  s: [q.board({ door: true, vent: 0.22, over: WHITE }), slit, panelled({ lit: true }), panelled(), q.leaves({ n: 4 }), q.leaves({ n: 4 }), panelled({ lit: true })], n: [q.window({}), white, white, white, q.window({}), white, white], e: [white, q.window({}), null], w: [slit, board, null] });

// ---- middle gate range beside the guest quarters, servants' range opposite ---------------------------------------------------
const mid = store(s, { x: 12.4, z: 9.4, turn: hp, bx: [2.45, 2.45, 2.5, 2.45], D: 2.7, plain, y: 0.35, H: 2.45, zone: OCHRE, solid: false, rock, s: [o.board({ over: OCHRE }), plain, null, plain], n: [o.board({ vent: 0.3, over: OCHRE }), null, o.board({ door: true, over: OCHRE }), plain] }); through(s, mid, 2, { fill: plain, top: 2.25 });
store(s, { x: -12.6, z: 9.6, turn: hp, bx: Array(5).fill(2.4), D: 2.9, plain, y: 0.35, zone: OCHRE, rock, s: [o.board({ door: true, over: OCHRE }), o.board({ vent: 0.3, over: OCHRE }), o.leaves(), flue({ lit: true }), o.board({ door: true, over: OCHRE })] });

// ---- middle guest quarters of 4 by 2 bays opposite the gate: hall, two rooms, book room ----------------------------------------
const school = house(s, { x: 25.5, z: 11.6, turn: 0.08, y: 0.55, up: 0.45, H: 2.7, zone: OCHRE, bx: Array(4).fill(2.5), bz: [2.4, 2.4], over: 1.1, rise: 2.2, spare: true, look: { lift: 0.48, course: 0.7, rafters: 1 }, rock, faces: 'sw', m: [0.8, 0.8, 1.2, 0.6], steps: { at: 0, w: 1.3 }, s: [flue({ lit: true }), flue(), flue({ lit: true }), flue()], n: [plain, o.window({}), plain, plain], e: [plain, o.window({})], w: [plain, o.window({})] });
school.f.box(-2.5, 2.5, 0.85, 0.97, school.Z, school.Z + 0.6, '#846650', { skip: 'n' }); for (const x of [-2.4, 0, 2.4]) school.f.box(x - 0.07, x + 0.07, 0.5, 0.86, school.Z + 0.42, school.Z + 0.56, '#6a5040', { skip: 'tb' });

// ---- store range opposite the guest quarters, gate range with the raised gate ---------------------------------------------------
store(s, { x: 34.9, z: 21, turn: Math.PI * 1.5 + 0.07, bx: [2.1, 2.1, 2.1, 2.1, 2.2, 1.5], D: 3.4, plain, y: 0.35, H: 2.5, zone: OCHRE, rock, s: [o.board({ door: true, over: OCHRE }), o.board({ vent: 0.3, over: OCHRE }), o.board({ door: true, over: OCHRE }), o.board({ vent: 0.3, over: OCHRE }), o.dark(), plain] });
gateRange(s, { x: 23.6, z: 34.2, y: 0.25, H: 2.5, D: 2.6, gate: 2.7, tall: 1.05, white: OCHRE, left: [2.3], right: [2.45, 2.45, 2.45, 2.45], ends: ['hip', 'hip'], top: 'hip', front: { l: [plain], r: [plain, o.bare({ rails: [0.45], high: true }), plain, plain] }, rear: { l: [o.board({ door: true, over: OCHRE })], r: [o.dark(), o.board({ door: true, over: OCHRE }), o.window({ w: 1.2, h: 1.1, lit: true }), o.window({ w: 0.8, h: 1.1 })] }, look: { course: 0.9, rear: 1.1 } });

// ---- shrine of 3 by 2 bays in its own wall behind the middle guest quarters -------------------------------------------------------
house(s, { x: 26, z: -2.6, y: 0.7, up: 0.2, H: 2.5, zone: OCHRE, bx: [2, 2.2, 2], bz: [2.3, 1.2], ends: ['gable', 'gable'], out: [0.9, 0.9], over: 1.05, rise: 1.8, spare: true, porch: { s: [0, 2] }, rock, faces: 's', m: [0.6, 0.6, 1, 0.5], steps: { at: 0, w: 1.4 }, s: [q.board({ door: true })], n: [plain], e: [plain, null], w: [plain, null] });
const wall = { h: 1.65, body: '#c3a06c', stone: '#928975', coarse: 5, courses: 1, front: -1 }, far = { ...wall, coarse: 9, courses: 0 };
yardWall(s, [[24.9, 3.8], [19, 3.8], [19, -7.6], [38.4, -7.6]], { ...far, front: 0 }); sideGate(s, 26, 3.8, 0, 0, { w: 1.7 }); yardWall(s, [[27.1, 3.8], [38.4, 3.8]], { ...far, front: 0 });

// ---- outer walls; the one beside the gate carries characters for luck -------------------------------------------------------------
flowerWall(k, [[8.4, 34.2], [19.9, 34.2]], () => 0, { h: 1.65, seg: 2.9, motifs: ['long'] }); s.block(k, 8.4, 19.9, 33.95, 34.45, 1.65);
yardWall(s, [[38.4, 34.2], [35, 34.2]], wall); yardWall(s, [[8.4, 34.2], [-15.6, 34.2]], wall); yardWall(s, [[-15.6, 34.2], [-15.6, -11], [19, -11], [19, -7.6]], far); yardWall(s, [[38.4, -7.6], [38.4, 34.2]], far);
yardWall(s, [[12.6, 2.9], [12.6, -10.7]], { ...far, front: 0 });
for (let i = 0; i < 9; i++) jar(k, -13.4 + (i % 3) * 0.9, -5.4 - Math.floor(i / 3) * 0.9, 0.05, 0.3 + 0.06 * (i % 4), i % 2 ? '#5a3f30' : '#4a352b');
tree(k, 6.4, -8.4, 6.5, 1.9, { seed: 5 }); tree(k, -4.6, 31, 7.5, 2.2, { seed: 2 }); for (const [x, z, r] of [[21, 28.6, 0.7], [30.4, 31.2, 0.8], [17.6, 17.4, 0.7], [-9.6, 30.8, 0.8], [34.6, -5, 0.8]]) bush(k, x, z, 0, r, { seed: x + 30 });

await publish(k, {
  id: 'cheongdo-ungang-house', name: '청도 운강고택과 만화정', en: 'Ungang House, Cheongdo', gu: '청도', enGu: 'Cheongdo', ...at, code: '18-0001060000000-37', level: 106.7,
  footprint: [[-16.2, -11.6], [19.6, -11.6], [19.6, -8.2], [39, -8.2], [39, 34.8], [27, 36.4], [20, 36.4], [-16.2, 34.8]], coll: s.coll,
  notes: {
    documented: 'two groups of ranges on square plans left and right of the main guest quarters, middle guest quarters with a book room, a door in the store behind the guest quarters that let the women pass. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0056344) adds the bays of guest quarters, middle guest quarters, inner store, women\'s quarters and shrine, the way each faces and the order in which the ranges stand round both yards. A report of Seoul Shinmun (5 April 2007) names wall patterns with the character for luck on the side of the guest quarters.',
    seen: 'fret railing, doors between panelled boards, base of squared grey stones, smoke holes below the rooms, narrow floor before the two middle rooms, raised gate with bars over its lintel.',
    estimated: 'four mapped outlines give place and heading of guest quarters with their store, women\'s quarters, middle guest quarters and store range. Places of gate, servants\' range, middle gate and shrine follow the text. Heights, bays in metres, walls; the signs on the wall only suggest characters.', left: 'the pavilion Manhwajeong, which stands some 300 m further north on the stream, the privies and the dragon heads.',
  },
});
