// Sudang house at Sanghang-ri, Yesan, 1637, renewed in 1846: a U closed by a gate range, long guest quarters outside its west wall.
// Documented: founded by a lady of the Jeonju Yi clan near the grave of her husband's grandfather, guest quarters and women's quarters typical of the
// region. The Encyclopedia of Korean Culture (E0043913) adds: hall of 3 bays in the middle, main room of 2 bays, upper room and kitchen of 2 bays
// on the right, floored room, side room and kitchen of 2 bays on the left, gate range of 3 bays of stores, 2 of the gate and 2 of a steward's
// room, guest quarters of 6 by 3 bays with a hall of 2 between a small study and a large one, glazed floor before the studies, four pyramid
// stones under the front posts, single eaves, hipped and gabled roofs.
// From photographs: gate range with squared stones in ochre mortar up to the rail, small barred windows, a tapered chimney at its corner, clipped
// shrubs on a low terrace, the wing with barred windows over boards, a bed of boulders with old pines before the guest quarters.
// Mapped: the women's quarters, a U of 18 by 17 m that opens to the south.
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { glazedBay } from '../houses/parts-glazed.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { base, C, compound, flight, publish, sideGate, yardWall, quad } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { tree } from '../houses2/parts-garden.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { house, hp, through, treads } from './parts-house.mjs';
import { stoneBay } from './parts-panels.mjs';
import { rockery } from './parts-yard.mjs';

const at = { lat: 36.668077, lon: 126.925053, ry: -0.318 };
const s = compound({ ...at, seed: 281, wood: 'dark', tint: { timber: '#5f4433', timberDark: '#3f2c20', board: '#694b36', red: '#7d5b41', greenHi: '#9b785a' } }), { k } = s;
const CREAM = '#e3cfa8', q = palette({ wood: '#4f3728', white: CREAM, dark: '#433023', board: '#6b4c36' }), over = CREAM, zone = CREAM, plain = q.bare({ rails: [0.45] }), rock = { size: 1.3, row: 0.36, hex: '#96805f', amt: 0.22, top: '#c2b190', step: '#a5967c' };
const lattice = u => q.door({ w: 1.4, h: 1.7, cols: 8, rows: 5, ...u }), stones = u => stoneBay({ wood: '#4f3728', white: CREAM, share: 0.62, step: 0.62, hex: '#c9ab84', mortar: '#9b7a55', ...u });
/** Barred window over a strip of boards, as in the wing seen from the yard. */
const barred = (f, a, b, y, t) => { const H = t - y, m = (a + b) / 2, w = Math.min(0.8, (b - a) / 2 - 0.2), c = f.v('#4f3728', 0.05); q.bare({ rails: [0.2, 0.52] })(f, a, b, y, t); for (const [p, r, n] of [[0.6, 0.92, 6], [0.25, 0.47, 9]]) { quad(f, m - w, m + w, y + H * p, y + H * r, 0.03, '#2c231b'); for (let i = 0; i <= n; i++) quad(f, m - w + 2 * w * i / n - 0.025, m - w + 2 * w * i / n + 0.025, y + H * p, y + H * r, 0.05, c); } };

// ---- women's quarters: open hall of three bays, an arm on each side ---------------------------------------------------------
const Y = 0.6, main = wing(s, { x: 0, z: -6, y: Y, up: 0.5, H: 2.85, zone, bx: [2.2, 2.35, 2.45, 2.45, 2.45, 2.2, 2], bz: [2.4, 2.6], over: 1.05, rise: 2.35, look: { lift: 0.44, course: 0.95, rear: 2, rafters: 1.3 }, porch: { s: [2, 4] }, s: [null, null, q.leaves({ n: 2 }), q.leaves({ n: 2 }), q.leaves({ n: 2 }), null, null], n: [plain, q.window({}), q.board({ over }), q.board({ over }), q.board({ over }), plain, plain], e: [plain, q.window({})], w: [q.window({}), plain] });
const left = wing(s, { x: -5.85, z: 1.35, turn: hp, y: Y - 0.1, up: 0.35, H: 2.65, zone, bx: [2.4, 2.4, 2.4, 2.4], bz: [4], ends: ['hip', 'joint'], out: [1, 3.2], over: 1, rise: 1.95, spare: true, look: { course: 0.95, lift: 0.4 }, into: [main], s: [q.board({ door: true, over }), barred, lattice({ lit: true }), lattice()], n: [q.window({}), q.leaves(), plain, plain], w: [q.board({ vent: 0.3, over })], e: [] });
const right = wing(s, { x: 5.8, z: 0.2, turn: -hp, y: Y - 0.1, up: 0.35, H: 2.65, zone, bx: [2.4, 2.4, 2.4], bz: [4], ends: ['joint', 'hip'], out: [3.2, 1], over: 1, rise: 1.95, spare: true, look: { course: 0.95, lift: 0.4 }, into: [main], s: [lattice({ lit: true }), barred, q.board({ door: true, over })], n: [plain, q.window({}), plain], e: [q.board({ vent: 0.3, over })], w: [] });
base(s, k, -8.9, 8.9, -9.2, -2.4, Y, { faces: 's', ...rock }); base(s, k, -8.5, -3, -2.4, 6.7, Y - 0.1, { faces: 'se', ...rock }); base(s, k, 3, 8.5, -2.4, 4.4, Y - 0.1, { faces: 'sw', ...rock }); flight(s, k.at(0, -2.4), 1.7, Y, 0, { hex: rock.step });

// ---- gate range that closes the U: steward's room of two bays, gate of two, stores of three -----------------------------------
const G = 0.55, gate = house(s, { x: 0, z: 10.9, y: G, up: 0.05, H: 2.6, zone, bx: [2.5, 2.5, 2.15, 2.15, 2.5, 2.5, 2.5], bz: [2.6], over: 1, rise: 1.65, solid: false, look: { lift: 0.42, course: 0.8, rear: 1.8, rafters: 1.1 }, rock: { ...rock, hex: '#8f8069' }, m: [1.4, 1, 1.7, 0.6], steps: { at: -2.32, w: 2 }, s: [stones({ high: true, lit: true }), stones(), null, null, stones(), stones(), stones()], n: [q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.board({ door: true, over }), null, null, lattice({ w: 1, lit: true }), q.window({})], e: [stones()], w: [stones({ high: true })] });
{ // of the two bays of the gate the left one is the way through, the right one a shelter closed at the back
  const [a, b] = [gate.S.s.P[2], gate.S.s.P[3]], f = gate.f; through(s, gate, 2, { fill: plain, top: 2.35 }); q.leaves({ n: 2 })(f.at(0, -0.9), b + 0.1, gate.S.s.P[4] - 0.1, G, G + 2.4); f.box(b + 0.12, gate.S.s.P[4] - 0.12, G, G + 0.42, -0.9, -0.3, '#80654a', { skip: 'bnew' }); plain(f.at(gate.S.s.P[4], 0, -hp), -1.2, 1.2, G, G + 2.4); f.box(a, gate.S.s.P[4], G + 2.38, G + 2.5, -1.2, 1.2, '#7d6a52', { skip: 'tew' });
}
k.cyl(-10.1, 11.9, -0.4, 3.1, 0.72, 0.42, 6, '#a48f72', { amt: 0.12, low: 0.8 }); k.cyl(-10.1, 11.9, 3.1, 3.3, 0.56, 0.5, 6, '#4b5054', { cap: true }); k.cyl(-10.1, 11.9, 3.3, 3.75, 0.22, 0.2, 6, '#6a4b3c', { cap: true }); s.block(k, -10.8, -9.4, 11.2, 12.6, 3.2);

// ---- guest quarters of six by three bays: small study, hall, large study behind a glazed floor, board store ---------------------
const guest = house(s, { x: -20.4, z: 1.6, y: 0.6, up: 0.55, H: 2.95, zone, bx: Array(6).fill(2.5), bz: [2, 2.3, 1.45], r: 0.14, over: 1.15, rise: 2.7, look: { lift: 0.5, course: 0.8, rear: 1.9, rafters: 1 }, porch: { s: [0, 5] }, rock, faces: 'swe', m: [0.8, 0.8, 1.1, 0.6], steps: { at: -2.5, w: 1.8 },
  s: [lattice({ lit: true }), q.leaves({ n: 4 }), q.leaves({ n: 4 }), lattice({ lit: true }), lattice(), q.board({ door: true, over })], n: [q.window({}), q.board({ door: true, over }), plain, plain, q.window({}), plain], e: [barred, barred, null], w: [plain, q.window({}), null] });
for (const i of [0, 3, 4]) glazedBay(guest.f.at(0, guest.Z - 0.04), guest.S.s.P[i] + 0.13, guest.S.s.P[i + 1] - 0.13, guest.floor, guest.top - 0.34, { n: 2, rows: 2, wood: '#5a4030', white: CREAM });
for (const x of guest.S.s.P.slice(1, 5)) guest.f.cyl(x, guest.Z, 0.55, 1.02, 0.36, 0.23, 4, '#b3a68f', { cap: true, low: 0.8 });
signboard(guest.f, 0, guest.top - 0.5, guest.Z - 1.3, { w: 1.5, h: 0.42, n: 3, ground: '#22201d' }); treads(guest, [-5, 2.6], { L: 1.2 });

k.box(-28, -13, -7, -1, -2, 4, '#7d705c', { skip: 't' }); // foundation down to the falling ground

// ---- wall between the houses with its door, walls round the back, garden before the guest quarters ------------------------------
const wall = { h: 1.6, body: '#c0a077', stone: '#9c8a6c', coarse: 4, courses: 1, front: 0 }, far = { ...wall, coarse: 10, courses: 0, front: -1 };
yardWall(s, [[-11.2, 10.4], [-11.2, 5.2]], wall); sideGate(s, -11.2, 4.2, -hp, 0, { w: 1.6 }); yardWall(s, [[-11.2, 3.2], [-11.2, -12.4]], { ...wall, coarse: 7, courses: 0 }); yardWall(s, [[-30.4, 4], [-30.4, -12.4], [11.4, -12.4], [11.4, 10.8], [10, 10.8]], { ...far, front: 1 });
rockery(k, -22.4, 12.8, 3.6, [[-1.8, 0.3, 0.55], [1.7, 1.1, 0.8], [2.3, -0.5, 0.6]], { n: 20, h: 0.42, seed: 22, squash: 0.75, hex: '#a89a82' }); s.block(k, -25.8, -19, 10.2, 15.4, 0.4);
oldTree(k, -22, 12.4, 0.3, { h: 6, r: 2.4, girth: 0.24, seed: 6, shadeHex: '#2f4526', midHex: '#486138', sunHex: '#5f7a48' }); tree(k, -28, 9.4, 7.4, 1.8, { seed: 3, bark: '#8d8373' });
for (const [x, z, r, h] of [[-12.6, 14, 0.75, 1.5], [-6.6, 14.6, 0.95, 0.75], [4.6, 14.8, 0.95, 0.75], [7.2, 14.6, 0.85, 0.7], [-28.6, 6.2, 0.8, 0.7], [9.4, -10.6, 0.8, 0.7]]) bush(k, x, z, 0, r, { seed: x + 50, h });

await publish(k, {
  id: 'yesan-sudang-house', name: '예산 수당고택', en: 'Sudang House, Yesan', gu: '충남 예산군', enGu: 'Yesan, Chungnam', ...at, code: '18-0002810000000-34', level: 87.6,
  footprint: [[-30.9, -12.9], [11.9, -12.9], [11.9, 11.4], [10.4, 15.8], [-13.6, 15.8], [-19, 16], [-26.4, 15.6], [-30.9, 11]], coll: s.coll,
  notes: {
    documented: 'house of 1637 renewed in 1846, guest quarters and women\'s quarters laid out as usual in the region. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0043913) adds the U of the women\'s quarters with a hall of three bays, the gate range of two, two and three bays before it, the guest quarters of six by three bays beyond the west wall with the order of their rooms, their glazed floor and the pyramid stones under four front posts.',
    seen: 'squared stones in ochre mortar on the gate range, barred windows, tapered chimney at the corner, clipped shrubs on a low terrace, bed of boulders with an old pine, long open floor with a dark name board.',
    estimated: 'one mapped outline gives place, heading and size of the women\'s quarters. Gate range and guest quarters follow the text and the photographs, their distance is a guess, as are heights, bays in metres and walls. The strokes on the board only suggest writing.', left: 'the rooms of half a bay behind the large study, the kitchen beside them and the shrine space at the end of the hall.',
  },
});
