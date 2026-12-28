// Donggye head house at Ganggye-ri, Geochang, 1820: guest quarters whose raised end room carries a second row of eaves.
// Documented: raised gate in its range, guest quarters on an L plan with a raised room at the corner under its own eyebrow roof, straight women's
// quarters behind them, a lower house on their right, a store on their left, a shrine with a gate in its own wall at the back; double rows of
// rooms as in the north, low bases and high floors as in the south. The Encyclopedia of Korean Culture (E0050611) adds guest quarters of 6 bays
// and 2.5 with a wing of 1.5, middle gate range of 3 on their left, store of 4 by 2 bays boarded below the middle rail, lower house of 4 bays,
// women's quarters of 8 by 3.5 bays (kitchen 2, main room 2, hall 2, two rooms), shrine of 3 bays with a front aisle.
// From photographs: gate range of ochre stones in mortar, gable of the raised room towards the yard, round bed with boulders and shrubs, a yard
// of storage jars, shrine of heavy square posts under a boarded gable.
// Mapped: women's quarters, the guest quarters with middle gate and wing in one outline, and the gate range on the road.
import { balustrade } from '../halls-south/parts-hall.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { C, compound, publish, sideGate, yardWall, quad } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { gateRange } from '../houses2/parts-gate.mjs';
import { jar, tree } from '../houses2/parts-garden.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { house, hp, store, through, treads } from './parts-house.mjs';
import { stoneBay } from './parts-panels.mjs';
import { eyebrow } from './parts-upper.mjs';
import { logs, rockery } from './parts-yard.mjs';

const at = { lat: 35.755344, lon: 127.828753, ry: 0.331 };
const s = compound({ ...at, seed: 205, wood: 'dark', tint: { timber: '#5e4636', timberDark: '#3e2d22', board: '#66503d', red: '#7a5a41', greenHi: '#96755a' } }), { k } = s;
const WHITE = '#e3dac6', q = palette({ wood: '#4f3b2d', white: WHITE, dark: '#443226', board: '#69523f' }), over = WHITE, plain = q.bare({ rails: [0.42] }), rock = { size: 2, row: 0.4, hex: '#a1967f', amt: 0.2, top: '#b7a78a', step: '#a99f8c' };
const lattice = u => q.door({ w: 1.35, h: 1.7, cols: 6, rows: 5, ...u }), stones = u => stoneBay({ step: 0.66, wood: '#4f3b2d', white: '#d6c094', ...u });

// ---- women's quarters: kitchen on the left, main room, hall, two rooms behind a high floor ------------------------------
const main = house(s, { x: 0, z: 0, y: 0.45, up: 0.75, H: 3, zone: WHITE, bx: Array(8).fill(2.24), bz: [1, 2.2, 2.2, 1.35], over: 1.1, rise: 2.7, look: { lift: 0.46, course: 1.05, rear: 2.2, rafters: 1.5 }, porch: { s: [2, 7] }, rock, faces: 'sw', m: [0.7, 0.7, 1, 0.5], steps: [],
  s: [q.board({ door: true, vent: 0.2, over }), q.board({ vent: 0.3, over }), lattice({ lit: true }), lattice({ lit: true }), q.leaves({ n: 4 }), q.leaves({ n: 4 }), lattice(), lattice({ lit: true })], n: [plain, q.window({}), q.leaves({ n: 2 }), q.leaves({ n: 2 }), plain, plain, q.board({ door: true, over }), plain], e: [plain, plain, q.window({}), null], w: [plain, q.board({ door: true, over }), plain, null] });
treads(main, [-2.4, 2.2, 6.6]);

// ---- guest quarters of six bays, two rows of rooms behind a floor ---------------------------------------------------------
const guest = house(s, { x: 1.2, z: 21.3, turn: 0.034, y: 0.5, up: 0.7, H: 2.95, zone: WHITE, bx: Array(6).fill(2.6), bz: [1.9, 1.9, 1.25], over: 1.1, rise: 2.35, look: { lift: 0.5, course: 0.85, rear: 1.7, rafters: 1.2 }, porch: { s: [1, 4] }, rock, faces: 'sw', m: [0.7, 0.3, 1, 0.5], steps: { at: -1.2, w: 2 },
  s: [q.window({ w: 1.5, h: 1, cols: 8 }), q.leaves({ n: 3 }), lattice({ lit: true }), lattice(), q.leaves({ n: 4 }), null], n: [plain, q.window({}), plain, q.window({}), q.board({ door: true, over }), plain], e: [plain, q.window({}), null], w: [plain, q.window({}), plain] });
treads(guest, [-4, 1.6], { L: 1.4 });

// ---- raised room at its right end: open floor on tall posts, a small roof with its gable to the yard, eyebrow eaves on three sides ----
const P = { x: 7.05, z: 25.6, X: 2.35, Z: 1.9 }, loft = wing(s, { x: P.x, z: P.z, turn: -hp + 0.034, y: 0.2, up: 1.15, H: 3.95, B: 0.16, zone: WHITE, bx: [2.05, 2.65], bz: [3.8], ends: ['joint', 'hip'], out: [2.6, 0.75], over: 0.75, rise: 1.75, solid: false, into: [guest], look: { lift: 0.5, course: 0.75, rear: 0.75, split: 0.5, rafters: 1 }, s: [null], e: [null], n: [null] });
{
  const f = loft.f, y = 1.35, e = y + 2.25, { X, Z } = P; quad(f.at(0, 0, 0), -X, X, 0.2, y - 0.12, Z - 0.9, '#2b231c'); s.block(f, -X, X, -Z, Z, y);
  for (let i = 0, n = 10; i < n; i++) { const z0 = -Z - 0.12 + (2 * Z + 0.24) * i / n, z1 = -Z - 0.12 + (2 * Z + 0.24) * (i + 1) / n; f.box(-X, X + 0.15, y - 0.12, y, z0, z1 - 0.02, '#80654a', { skip: 'w' + (i ? 'n' : '') + (i < n - 1 ? 's' : ''), amt: 0.1 }); }
  balustrade(f, [-0.4, Z + 0.08], [X + 0.1, Z + 0.08], y, { h: 0.5, gap: 0.95 }); balustrade(f, [X + 0.1, Z + 0.08], [X + 0.1, -Z - 0.08], y, { h: 0.5, gap: 0.95 }); balustrade(f, [X + 0.1, -Z - 0.08], [-0.4, -Z - 0.08], y, { h: 0.5, gap: 0.95 });
  for (const [t, half, d] of [[0, X, Z], [1, Z, X], [2, X, Z]]) { const g = f.at(0, 0, t * hp); g.box(-half, half, e, e + 0.2, d - 0.1, d + 0.08, C.timber, { skip: 'n' }); quad(g, -half, half, e + 0.2, loft.top - 0.3, d - 0.02, WHITE); for (let i = 1; i < 4; i++) quad(g, -half + half * i / 2 - 0.05, -half + half * i / 2 + 0.05, e + 0.2, loft.top - 0.3, d + 0.02, '#4f3b2d'); }
  eyebrow(f, { X, Z, y: e + 0.62, reach: 1.15, drop: 0.55, sides: 'sen', course: 0.58, props: 0.1 });
}

// ---- middle gate range on the left of the guest quarters, store of four by two bays, lower house facing west ----------------
const mid = store(s, { x: -9.75, z: 20.9, turn: 0.034, bx: [2.05, 2.2, 2.05], D: 2.5, plain, y: 0.25, H: 2.45, zone: WHITE, solid: false, rock, ends: ['gable', 'joint'], out: [0.7, 1.6], into: [guest], e: [], s: [q.bare({ rails: [0.42], high: true }), null, plain], n: [q.board({ door: true, over }), null, plain] }); through(s, mid, 1, { fill: plain, top: 2.25 });
const barn = house(s, { x: -12, z: 11.2, turn: hp, y: 0.35, up: 0.05, H: 2.9, zone: WHITE, bx: Array(4).fill(2.4), bz: [2.1, 2.1], over: 0.95, rise: 1.95, spare: true, look: { course: 1.1, rear: 2 }, rock, faces: 's', m: [0.4, 0.4, 0.8, 0.3], s: [q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.board({ door: true, over }), q.board({ vent: 0.3, over })], n: [plain], e: [q.board({ over }), q.board({ vent: 0.3, over })], w: [q.board({ over })] });
house(s, { x: 11.9, z: 10.7, turn: -hp, y: 0.35, up: 0.55, H: 2.6, zone: WHITE, bx: Array(4).fill(2.35), bz: [2.4, 1.1], over: 0.95, rise: 1.8, spare: true, look: { course: 1.1, rear: 2 }, porch: { s: [0, 3] }, rock, faces: 's', m: [0.5, 0.5, 0.8, 0.3], s: [lattice({ w: 1.1 }), q.leaves(), lattice({ w: 1.1, lit: true }), q.board({ door: true, over })], n: [plain], e: [plain, null], w: [q.window({}), null] });
for (const [v, h] of [[barn, 0.5]]) logs(v.f, 2.7, 4.6, 0.36, h, v.Z + 0.62);

// ---- shrine behind the house: three bays, square posts on square stones, boarded gables; wall and gate -----------------------
const shrine = house(s, { x: 4.2, z: -13.4, y: 0.6, up: 0.08, H: 2.75, zone: WHITE, bx: [2, 2.2, 2], bz: [2.3, 1.35], r: 0.17, ends: ['gable', 'gable'], out: [1, 1], over: 1.05, rise: 1.9, look: { lift: 0.4, course: 0.85, rear: 2, rafters: 1, gable: '#a5754c' }, mortar: 's', porch: { s: [0, 2] }, rock: { size: 1.9, row: 0.3, hex: '#b9ad97', amt: 0.1, top: '#bfb39d', step: '#b9ad97' }, faces: 's', m: [0.7, 0.7, 0.9, 0.5], steps: { at: 0, w: 1.8 }, s: [q.board({ door: true, width: 0.5 }), q.door({ w: 1.5, h: 1.85, cols: 6 }), q.board({ door: true, width: 0.5 })], n: [plain], e: [plain, null], w: [plain, null] });
for (const x of [-3.1, -1.1, 1.1, 3.1]) shrine.f.box(x - 0.24, x + 0.24, 0.55, 0.82, shrine.Z - 0.24, shrine.Z + 0.24, '#c0b6a2', { skip: 'b', low: 0.85 });
const wall = { h: 1.65, body: '#bb9c6d', stone: '#a0906f', coarse: 4, courses: 1, front: -1 }, far = { ...wall, coarse: 14, courses: 0 };
yardWall(s, [[3.3, -8.4], [-1, -8.4], [-1, -18.2]], { ...far, front: 1 }); sideGate(s, 4.2, -8.4, 0, 0, { w: 1.7 }); yardWall(s, [[5.1, -8.4], [14.8, -8.4]], { ...far, front: 0 });
for (let i = 0; i < 14; i++) jar(k, -13.6 + (i % 7) * 1.15, -14.6 - Math.floor(i / 7) * 1.05, 0.02, 0.3 + 0.07 * ((i * 5) % 4), ['#5a3a2c', '#4a3128', '#6a4636'][i % 3]);

// ---- gate range on the road: rooms of ochre stone on both sides of the raised gate -------------------------------------------
gateRange(s, { x: 4.6, z: 39.4, turn: 0.16, y: 0.2, H: 2.6, D: 2.8, gate: 2.6, tall: 1, white: '#d6c094', left: [2.8, 2.8], right: [2.8, 2.8], ends: ['hip', 'hip'], top: 'hip', front: { l: [stones(), stones({ high: true })], r: [stones(), stones()] }, rear: { l: [q.window({ lit: true }), q.board({ door: true, over })], r: [q.board({ door: true, over }), q.window({})] }, sides: { l: stones(), r: stones() }, look: { course: 0.85, rear: 1.2 } });

// ---- walls, round bed with boulders, trees ----------------------------------------------------------------------------------
yardWall(s, [[-2.4, 40.6], [-15.4, 42.6]], { ...wall, coarse: 4 }); yardWall(s, [[-15.4, 42.6], [-15.4, -18.2], [14.8, -18.2]], far); yardWall(s, [[14.8, -18.2], [14.8, 37.6], [11.5, 38.3]], far);
yardWall(s, [[-13.3, 20.8], [-15.2, 20.8]], { ...far, front: 0 }); yardWall(s, [[9.6, 20], [14.6, 20]], { ...far, front: 0 });
rockery(k, -3.6, 31.4, 2.7, [[-0.9, 0.4, 0.75], [0.8, 0.9, 0.7], [0.3, -0.9, 0.7], [1.5, -0.4, 0.5], [-1.5, -0.7, 0.5]], { n: 12, h: 0.6, seed: 12, squash: 0.8 }); s.block(k, -6, -1.2, 29.4, 33.4, 0.6);
for (const [x, z, r] of [[11.2, 27.4, 0.7], [12, 28.8, 0.85], [11.4, 30.4, 0.6]]) k.cyl(x, z, -0.4, r * 0.9, r, r * 0.6, 6, '#928b7d', { cap: true, amt: 0.2, low: 0.7 });
tree(k, 12.6, 33, 6, 1.8, { seed: 4 }); tree(k, -13, -11, 6.5, 1.9, { seed: 8 }); for (const [x, z, r] of [[-13.4, 27, 0.9], [-13.2, 36, 0.8], [13, -11.6, 0.9], [12.8, 24, 0.9]]) bush(k, x, z, 0, r, { seed: x + 60 });

await publish(k, {
  id: 'geochang-donggye-house', name: '거창 동계종택', en: 'Donggye Head House, Geochang', gu: '거창', enGu: 'Geochang', ...at, code: '18-0002050000000-38', level: 288.4,
  footprint: [[-15.9, -18.7], [15.3, -18.7], [15.3, 38.2], [12.8, 41.2], [-2.4, 43.6], [-15.9, 43.2]], coll: s.coll,
  notes: {
    documented: 'raised gate in its range, guest quarters on an L plan with a raised room under its own eyebrow roof, straight women\'s quarters behind, lower house on the right, store on the left, shrine with a gate in its own wall at the back, low bases with high floors. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0050611) adds the bays of every range but the gate range, the order of the rooms and the middle gate on the left of the guest quarters.',
    seen: 'gate range of ochre stones in mortar, gable of the raised room towards the yard with thin props under its lower eaves, round bed with boulders and shrubs, yard with storage jars, shrine of heavy square posts under boarded gables.',
    estimated: 'three mapped outlines give place, size and heading of women\'s quarters, guest quarters with middle gate and gate range. Store, lower house and shrine are placed by the text. Heights, bays in metres, the bays of the gate range, line of the walls and where the jars stand.', left: 'the privy behind the store and the beasts on the ridges.',
  },
});
