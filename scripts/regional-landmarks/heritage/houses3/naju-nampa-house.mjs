// Nampa house in the old town of Naju: women's quarters of 1884, among the largest single houses of the province, modelled on offices of the state.
// Documented: built in 1884, rebuilt in parts in the 1910s and 1930s. The Encyclopedia of Korean Culture (E0069060) gives women's quarters of
// seven and a half by two bays with floors in front, behind and on the right, from left to right a kitchen of two and a half bays, main room of
// two, hall of two with doors of four leaves, small room; outer guest quarters of 1932, a lower house, a gate range east of the guest quarters,
// a cottage used as a study.
// From photographs: long tiled house on a pale base of one course, dark lattice doors between white panels, an open floor at the right end
// with fire wood below, a cottage under fresh straw with a clay screen round its hearth, beds edged with stones, yard walls of piled stones.
// Mapped: outlines of 23 by 11.5 m (women's quarters), 7.5 by 14.5 and 5.7 by 12.6 m west of it, 12 by 6.4 m behind it and one of 11 by 9 m in front.
import { deck } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { compound, publish, yardWall, C } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { jar, tree } from '../houses2/parts-garden.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { house, hp, store, through, treads } from './parts-house.mjs';
import { strawWing } from './parts-straw.mjs';
import { clayScreen, gardenBed, logs } from './parts-yard.mjs';

const at = { lat: 35.030533, lon: 126.71842, ry: 0.2454 };
const s = compound({ ...at, seed: 263, wood: 'dark', tint: { timber: '#5a4334', timberDark: '#3b2c22', board: '#604939', red: '#6c503b', greenHi: '#8a6b50' } }), { k } = s;
const WHITE = '#e7e2d6', CLAY = '#c4a27a', q = palette({ wood: '#4e3a2c', white: WHITE, dark: '#3f2f24' }), o = palette({ wood: '#5b4635', white: CLAY, dark: '#4a382b' }), over = WHITE, mud = o.bare({ rails: [0.45] });
const lattice = u => q.door({ w: 1.75, h: 1.85, cols: 12, rows: 5, ...u }), granite = { size: 1.6, row: 0.4, hex: '#b5aea0', amt: 0.1, top: '#b8ad98', step: '#b5aea0' };

// ---- women's quarters: seven and a half bays and an open floor along the right end --------------------------------------
const B = 2.64, Y = 0.45, main = house(s, { x: 0, z: 0, y: Y, up: 0.7, H: 3.05, zone: WHITE, bx: [B / 2, B, B, B, B, B, B, 2.2, 1.35], bz: [1.3, 2.5, 2.5, 1.4], over: 1.2, rise: 3, mortar: 's', look: { lift: 0.5, course: 0.8, rear: 1.5, rafters: 1.1 }, porch: { s: [3, 8], n: [0, 5] }, rock: granite, m: [0.8, 0.8, 1.1, 0.8], steps: { at: 2.2, w: 1.8 },
  s: [q.board({ vent: 0.25, over }), q.board({ door: true, over }), q.window({ w: 1.6, h: 1.1, cols: 8 }), lattice({ lit: true }), lattice({ lit: true }), q.leaves({ n: 4 }), q.leaves({ n: 4 }), lattice({ w: 1.4 }), null], n: [null, q.window({}), q.leaves({ n: 4 }), q.leaves({ n: 4 }), q.window({}), q.bare(), q.bare(), q.board({ door: true, over }), q.bare()], w: [q.bare(), q.window({}), q.board({ vent: 0.3, over }), q.bare()], e: [null, null, null, null] });
{ // the right end: wall of the small room one aisle back, its floor stands free on the posts, fire wood below
  const f = main.f, a = main.X - 1.35, y = main.floor, e = f.at(0, 0, hp); deck(f, [a, main.X + 0.15], [-main.Z, main.Z - 1.4], y, { t: 0.13, along: 'x', gap: 0.8, edges: 'e' });
  [[-main.Z + 1.3, q.window({ lit: true })], [-main.Z + 3.8, lattice({ w: 1.4 })]].forEach(([z, fill]) => fill(e.at(0, a), -z - 2.4, -z - 0.1, y, main.top - 0.3)); q.dark()(e.at(0, a + 0.5), -main.Z, main.Z, Y, y);
  logs(e, -2.2, 1.2, Y, 0.55, main.X - 0.25); signboard(f, B * 1.75, main.top - 0.5, main.Z - 1.28, { w: 1.5, h: 0.42, n: 4 }); treads(main, [-1.1, 6.8], { d: 0.7 });
}

// ---- lower house and store on their mapped places in the west -------------------------------------------------------------
house(s, { x: -17.3, z: 14.4, turn: hp, y: 0.35, up: 0.4, H: 2.55, zone: WHITE, bx: Array(5).fill(2.4), bz: [1.2, 2.6, 1.2], over: 1.05, rise: 2.1, spare: true, look: { lift: 0.4, course: 1 }, porch: { s: [1, 3] }, rock: granite, m: [0.7, 0.7, 0.9, 0.5], s: [q.board({ door: true, over }), q.door({ lit: true }), q.door(), q.leaves(), q.board({ door: true, over })], n: [q.bare(), q.window({})], e: [q.bare()], w: [q.bare()] });
store(s, { x: -18.4, z: -3, turn: hp, bx: Array(4).fill(2.6), D: 3, plain: mud, y: 0.3, zone: CLAY, look: { course: 1.1 }, s: [o.board({ door: true, over: CLAY }), o.board({ vent: 0.3, over: CLAY }), o.board({ door: true, over: CLAY }), o.board({ vent: 0.3, over: CLAY })] });

// ---- outer guest quarters of 1932 with a room behind its right end --------------------------------------------------------
const gt = -0.245, guest = house(s, { x: -2.9, z: 28.6, turn: gt, y: 0.45, up: 0.5, H: 2.7, zone: WHITE, bx: Array(4).fill(2.3), bz: [2.7, 1.3], over: 1.05, rise: 2.1, mortar: 's', look: { lift: 0.45, course: 0.9, rafters: 1.2 }, porch: { s: [0, 3] }, rock: granite, m: [0.7, 0.7, 1, 0.6], steps: { at: 0, w: 1.6 }, s: [lattice({ w: 1.5, lit: true }), lattice({ w: 1.5 }), q.leaves({ n: 4 }), lattice({ w: 1.5, lit: true })], n: [null, q.window({}), q.bare(), q.window({})], e: [q.window({}), null], w: [q.bare(), null] });
{ const p = guest.f.w([3.2, 0, -3.3]); wing(s, { x: p[0], z: p[2], turn: gt + hp, y: 0.45, up: 0.05, H: 2.55, zone: WHITE, bx: [2.6], bz: [2.6], ends: ['joint', 'gable'], out: [2.2, 0.7], over: 0.95, rise: 1.5, spare: true, into: [guest], s: [q.window({})], n: [q.board({ door: true, over })], e: [q.bare()] }); signboard(guest.f, 0, guest.top - 0.55, guest.Z - 1.18, { w: 1.4, h: 0.42, n: 4 }); }

// ---- cottage under straw behind the house --------------------------------------------------------------------------------
const hut = house(s, { build: strawWing, x: -7.6, z: -15.6, turn: -0.29, y: 0.35, up: 0.4, H: 2.15, zone: CLAY, bx: [2.1, 2.1, 2.1, 2.1], bz: [2.4, 1], over: 1, rock: { ...granite, hex: '#9f9585', top: '#a58a69' }, m: [0.6, 0.6, 0.9, 0.5], porch: { s: [0, 2] }, thatch: { h: 1.75, tint: { tones: ['#c3a674', '#b99b69', '#c9ad7c', '#b2945f'], rim: '#94784c', braid: '#a98a58' } }, s: [q.door({ w: 1.1, h: 1.5 }), q.door({ w: 1.1, h: 1.5, lit: true }), q.door({ w: 1.1, h: 1.5 }), o.dark()], n: [mud, mud, o.window({}), mud], e: [mud, null], w: [mud, null] });
clayScreen(s, hut.f, 3, hut.Z + 0.55, 1.5, { h: 1.55, from: -1.7, to: 1.7, squash: 0.7, y: 0.1 });
gardenBed(k, -15.6, -10.6, -10.4, -7.8); gardenBed(k, -2.4, -12.4, 2, -8.9, { rows: 4 }); for (let i = 0; i < 7; i++) jar(k, 5.4 + (i % 4) * 0.85, -6.8 - Math.floor(i / 4) * 0.8 + (i % 4) * 0.12 + 0.3, 0.05, 0.28 + 0.06 * (i % 3), i % 2 ? '#5a3f30' : '#4a352b');

// ---- gate range on the street in the east, walls of piled stones, trees --------------------------------------------------
const gate = store(s, { x: 18.2, z: 20, turn: hp, bx: [2.3, 2.7, 2.3, 2.3], D: 2.5, plain: q.bare({ rails: [0.45] }), y: 0.25, H: 2.6, solid: false, zone: WHITE, s: [q.bare({ rails: [0.45] }), null, q.bare({ rails: [0.45], high: true }), q.bare({ rails: [0.45] })], n: [q.door({ lit: true }), q.board({ door: true, over }), null, q.plain()] }); through(s, gate, 1, { fill: q.plain(), top: 2.4 });
const wall = { h: 1.75, foot: 1.3, body: '#a08a6c', stone: '#94866f', coarse: 3.6, courses: 1, front: -1 }, far = { ...wall, coarse: 8, courses: 0 };
yardWall(s, [[19.4, 34.6], [-22.8, 34.6]], { ...wall, coarse: 4 }); yardWall(s, [[-22.8, 34.6], [-22.8, -22.4], [-16, -22.4], [0.5, -17.8], [4.4, -9.6], [19.4, -2.4]], far); yardWall(s, [[19.4, -2.4], [19.4, 14.7]], wall); yardWall(s, [[19.4, 25.3], [19.4, 34.6]], wall);
yardWall(s, [[-13, 21.6], [-10.4, 22.2]], { ...far, front: 0 }); yardWall(s, [[5, 24.8], [10.8, 26.4], [10.8, 34.3]], { ...far, front: 0, h: 1.5, foot: 1.05 });
tree(k, 15, 30.6, 7.5, 2.4, { seed: 3 }); tree(k, 14.6, 5.6, 6.5, 2, { seed: 8 }); for (const [x, z, r] of [[-11.2, 26.8, 0.9], [7.4, 31.8, 0.9], [13, 11.6, 0.8], [-3.6, -11.4, 0.7]]) bush(k, x, z, 0, r, { seed: x + 60 });

await publish(k, {
  id: 'naju-nampa-house', name: '나주 남파고택', en: 'Nampa House, Naju', gu: '나주', enGu: 'Naju', ...at, code: '18-0002630000000-36', level: 23,
  footprint: [[-23.4, -23], [-15.9, -23], [0.9, -18.4], [4.8, -10], [20, -2.8], [20, 35.2], [-23.4, 35.2]], coll: s.coll,
  notes: {
    documented: 'very large women\'s quarters of 1884 beside parts of the 1910s and 1930s. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0069060) adds seven and a half bays with floors in front, behind and on the right, the order of kitchen, main room, hall and small room, guest quarters of 1932, a lower house, a gate range east of the guest quarters and a cottage for study.',
    seen: 'lattice doors between white panels, pale base, open floor at the right end with fire wood below, cottage under fresh straw with a clay screen, beds edged with stones, walls of piled stones.',
    estimated: 'five mapped outlines give place and size of the houses, which outline is which house follows from size and text only. Heights, inner bays in metres, the form of guest quarters, lower house, store and gate range, the walls. The strokes on the boards only suggest writing.', left: 'the raised loft behind the small room, the kindergarten and bath house on the same plot.',
  },
});
