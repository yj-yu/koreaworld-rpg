// Kim Hangmuk house at Yurwon-ri, Goesan, known as Chilseong house: a U of about 1800 behind ranges and patterned walls of about 1900.
// Documented: gate range of 11 bays, outer yard with a store of 6 bays (heated rooms at both ends) on its left, middle gate range above it, guest
// quarters on the right; behind the middle gate a shed on the left and a second gate on the right to the women's quarters, a U with the hall in
// the middle, main room and a whole side of kitchen on the left, side room on the right, a floor along their front; guest quarters on an L plan
// with a raised floor beside the large room. The Encyclopedia of Korean Culture (E0005388) adds guest quarters of 5 bays, kitchen of 3 bays,
// main room and hall of 2 each, a right wing with a passage, a small room, a kitchen and a store, all turned to the south.
// From the tourist record (ktriptips 1433369, Korea Tourism text): fret of brick in the gables of the guest quarters, characters for long life and
// luck and doubled octagons in the wall of the store, flower walls, guest yard one step higher behind a small gate of its own.
// From photographs: yellow plaster, red rafters, white leaves beside the windows, low floors along the wings, raised gate between low ranges.
// Mapped: the women's quarters, a U of 17 by 13 m.
import { flowerWall } from '../halls-chungcheong/parts-walls.mjs';
import { railing } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { base, compound, flight, publish, sideGate, yardWall } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { gateRange } from '../houses2/parts-gate.mjs';
import { bench, jar, tree } from '../houses2/parts-garden.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { house, hp, store, through, treads } from './parts-house.mjs';
import { brickGable, signBay } from './parts-panels.mjs';

const at = { lat: 36.781762, lon: 127.859338, ry: 0.1675 };
const s = compound({ ...at, seed: 136, wood: 'dark', tint: { timber: '#5f4434', timberDark: '#3f2c21', board: '#694c39', red: '#8d5334', greenHi: '#b06a40' } }), { k } = s;
const GOLD = '#dcb873', q = palette({ wood: '#4f382a', white: GOLD, dark: '#453125', board: '#6b4e3a' }), over = GOLD, zone = GOLD, plain = q.bare({ rails: [0.42] }), rock = { size: 1.6, row: 0.38, hex: '#9c9281', amt: 0.18, top: '#b59f7e', step: '#a29a8b' };
const eared = u => q.window({ w: 1.15, h: 1.05, sill: 0.42, cols: 6, rows: 4, rails: [0.18], ...u }), door = u => q.door({ w: 1.05, h: 1.65, ear: 0.45, cols: 6, rows: 5, ...u }), stores = [q.board({ door: true, over }), q.board({ vent: 0.3, over })];

// ---- women's quarters: a U with hall and main room between the arms ---------------------------------------------------------
const Y = 0.55, main = wing(s, { x: -0.1, z: -4.55, y: Y, up: 0.42, H: 2.75, zone, bx: [2.9, 2.4, 2.4, 2.4, 2.4, 2.8], bz: [2.7, 1.35], over: 1.05, rise: 2.15, mortar: 's', look: { lift: 0.42, course: 0.85, rear: 1.7, rafters: 1 }, porch: { s: [1, 4] }, s: [null, eared({ lit: true }), eared(), q.leaves({ n: 4 }), q.leaves({ n: 4 }), null], n: [plain, q.leaves({ n: 2 }), q.leaves({ n: 2 }), q.window({}), plain, q.board({ door: true, over })], e: [plain, null], w: [q.board({ vent: 0.3, over }), plain] });
const kitchen = wing(s, { x: -6.35, z: 0.1, turn: hp, y: Y - 0.1, up: 0.05, H: 2.6, zone, bx: [2.65, 2.65], bz: [2.9], ends: ['gable', 'joint'], out: [0.85, 3], over: 1, rise: 1.65, spare: true, look: { course: 0.95, lift: 0.3 }, into: [main], s: [q.board({ door: true, vent: 0.22, over }), q.board({ door: true, over })], n: [q.board({ vent: 0.35, over }), plain], w: [q.board({ over })], e: [] });
const arm = wing(s, { x: 6.1, z: 0.95, turn: -hp, y: Y - 0.1, up: 0.4, H: 2.6, zone, bx: [1.4, 2.7, 2.9], bz: [2, 0.95], ends: ['joint', 'gable'], out: [3, 0.85], over: 1, rise: 1.65, spare: true, look: { course: 0.95, lift: 0.3 }, into: [main], porch: { s: [1, 1] }, s: [q.dark(), door({ lit: true }), q.board({ door: true, over })], n: [q.board({ vent: 0.3, over }), q.window({}), plain], e: [plain, plain], w: [] });
base(s, k, -8.6, 8.4, -7.2, -1.6, Y, { faces: 's', ...rock }); base(s, k, -8.3, -4, -1.6, 3.3, Y - 0.1, { faces: 'se', ...rock }); base(s, k, 3.9, 8, -1.6, 5, Y - 0.1, { faces: 'sw', ...rock }); flight(s, k.at(0.6, -1.6), 1.5, Y, 0, { hex: rock.step });
treads(main, [-2.4, 2.4], { d: 0.6 }); bench(k, -1.8, 1.6, 2, 1.3, { h: 0.42 }); for (let i = 0; i < 6; i++) jar(k, -7.6 + i * 0.85, -8.9, 0.02, 0.3 + 0.06 * ((i * 5) % 4), i % 2 ? '#5a3f30' : '#4a3429');

// ---- middle gate range with its shed, second gate on the right towards the women's yard -----------------------------------------
const mid = store(s, { x: -1.4, z: 11, bx: [2.3, 2.4, 2.3, 2.3, 2.3, 2.3], D: 2.5, plain, y: 0.25, H: 2.4, zone, rock, solid: false, look: { course: 0.95 }, s: [plain, null, q.bare({ rails: [0.42], high: true }), plain, plain, q.bare({ rails: [0.42], high: true })], n: [q.board({ door: true, over }), q.window({ lit: true }), stores[0], stores[1], null, plain] }); through(s, mid, 1, { fill: plain, top: 2.2 });
const wall = { h: 1.6, body: '#c9a068', stone: '#97897a', coarse: 5, courses: 1, front: -1 }, far = { ...wall, coarse: 10, courses: 0 };
yardWall(s, [[-8.2, 6.6], [1.9, 6.6]], { ...wall, coarse: 6, front: -1 }); sideGate(s, 2.9, 6.6, 0, 0, { w: 1.7 }); yardWall(s, [[3.9, 6.6], [8.9, 6.6]], { ...wall, coarse: 6, front: -1 }); yardWall(s, [[8.9, 11], [8.9, 3.4]], { ...far, front: 0 });

// ---- guest quarters on their higher yard: side room, hall, large room, raised floor at the east end; two rooms bent off behind -----
const U = 0.45, guest = house(s, { x: 16.4, z: 3.6, y: U + 0.4, ground: U, up: 0.5, H: 2.8, zone, bx: [2.3, 2.3, 2.3, 2.3, 2.3], bz: [2.5, 1.35], over: 1.1, rise: 2.2, mortar: 's', look: { lift: 0.48, course: 0.75, rear: 1.5, rafters: 0.9 }, porch: { s: [0, 3] }, rock, faces: 'swe', m: [0.8, 0.8, 1, 0.5], steps: { at: 0.6, w: 1.5 },
  s: [door({ lit: true }), q.leaves({ n: 4 }), door({ lit: true }), door(), null], n: [plain, q.leaves({ n: 2 }), q.window({}), q.window({}), plain], e: [null, null], w: [q.window({}), null] });
railing(guest.f, [[3.5, guest.Z + 0.14], [guest.X + 0.14, guest.Z + 0.14], [guest.X + 0.14, -guest.Z - 0.05]], guest.floor, { h: 0.5, gap: 0.85 });
{ const f = guest.f, [a, b] = guest.S.s.P.slice(4), y = guest.floor; f.box(a, b + 0.14, y - 0.13, y, -guest.Z, guest.Z + 0.14, '#80654a', { skip: 'w', amt: 0.08 }); plain(f.at(a, 0, hp), -guest.Z, guest.Z - 1.35, y, guest.top - 0.3); }
brickGable(guest, 1); brickGable(guest, -1);
wing(s, { x: 12.1, z: -2.3, turn: -hp, y: U + 0.3, up: 0.4, H: 2.55, zone, bx: [2.3, 2.3, 1.9], bz: [2.4], ends: ['gable', 'joint'], out: [0.8, 3], over: 1, rise: 1.65, spare: true, look: { course: 0.95, lift: 0.3 }, into: [guest], s: [stores[0], door({ w: 0.95, lit: true }), door({ w: 0.95 })], n: [q.window({}), plain, plain], w: [plain], e: [] });
base(s, k, 10.2, 13.8, -6.1, 1.2, U + 0.3, { faces: 'w', bottom: { w: U }, ...rock });
base(s, k, 8.9, 24.6, -9.4, 12.6, U, { faces: 's', ...rock, size: 2.2, top: '#b8ae98' });
flowerWall(k, [[8.9, 12.6], [13.4, 12.6]], () => U, { h: 1.6, seg: 2.25, motifs: ['long', 'blossom'] }); flowerWall(k, [[15.4, 12.6], [24.6, 12.6]], () => U, { h: 1.6, seg: 2.3, motifs: ['meander', 'long', 'blossom', 'meander'] });
s.block(k, 8.9, 13.4, 12.35, 12.85, U + 1.6); s.block(k, 15.4, 24.6, 12.35, 12.85, U + 1.6); sideGate(s, 14.4, 12.6, 0, U, { w: 1.7 }); flight(s, k.at(14.4, 12.75), 1.6, U, 0, { rise: 0.16, hex: rock.step });

// ---- store of six bays on the left of the outer yard, signs of brick on its walls ------------------------------------------------
house(s, { x: -14.6, z: 15.4, turn: hp, y: 0.3, up: 0.05, H: 2.5, zone, bx: Array(6).fill(2.3), bz: [2.7], over: 0.95, rise: 1.6, spare: true, look: { course: 0.95 }, rock, faces: 's', m: [0.4, 0.4, 0.8, 0.3], s: [q.window({ w: 0.9, lit: true }), ...stores, ...stores, q.window({ w: 0.9 })], n: [signBay(['octagon']), signBay(['long']), signBay(['luck']), signBay(['octagon']), signBay(['long']), signBay(['luck'])], e: [signBay(['long', 'octagon'])], w: [signBay(['octagon', 'luck'])] });

// ---- gate range of eleven bays --------------------------------------------------------------------------------------------------
gateRange(s, { x: 0, z: 27.2, y: 0.2, H: 2.35, D: 2.6, gate: 2.5, tall: 0.95, white: GOLD, left: Array(5).fill(2.25), right: Array(5).fill(2.25), front: { l: [plain, plain, q.bare({ rails: [0.42], high: true }), plain, plain], r: [plain, q.bare({ rails: [0.42], high: true }), plain, plain, plain] }, rear: { l: [q.dark(), ...stores, q.window({ lit: true }), stores[0]], r: [stores[0], q.window({ w: 0.9 }), ...stores, q.dark()] }, look: { course: 1, rear: 1.1 } });

k.box(-12, 12, -7, -1, 26, 28, '#7d705c', { skip: 't' }); // foundation down to the falling ground

// ---- outer walls, garden of the guest yard, trees ---------------------------------------------------------------------------------
yardWall(s, [[-13.2, 27.2], [-17.2, 27.2]], wall); yardWall(s, [[-17.2, 27.2], [-17.2, -10.4], [8.9, -10.4]], far); yardWall(s, [[8.9, -10.4, U], [24.8, -10.4, U], [24.8, 12.6, U]], far); yardWall(s, [[15.6, 12.9], [15.6, 27.2], [13.2, 27.2]], { ...far, front: -1 }); yardWall(s, [[8.9, 3.4], [8.9, -10.4]], { ...far, front: 0 });
yardWall(s, [[-10, 11], [-17, 11]].reverse(), { ...far, front: 0 });
tree(k, 22.4, 9.6, 6, 1.7, { y: U, seed: 4 }); tree(k, -14.4, -7, 7, 2.1, { seed: 6 }); for (const [x, z, r, y] of [[10.6, 10.6, 0.8, U], [18.8, 10.8, 0.7, U], [22.8, -3, 0.9, U], [12.6, 17, 0.8, 0], [-10.6, 24, 0.7, 0], [-14.6, 5, 0.8, 0]]) bush(k, x, z, y, r, { seed: x + 40 });

await publish(k, {
  id: 'goesan-kim-hangmuk-house', name: '괴산 김항묵 고택', en: 'Kim Hangmuk House, Goesan', gu: '괴산', enGu: 'Goesan', ...at, code: '18-0001360000000-33', level: 125.9,
  footprint: [[-17.7, -10.9], [25.3, -10.9], [25.3, 13.4], [16.1, 13.4], [16.1, 28], [13, 29.6], [-13, 29.6], [-17.7, 28]], coll: s.coll,
  notes: {
    documented: 'gate range of eleven bays with a raised gate, store of six bays on the left of the outer yard with rooms at both ends, middle gate range above it, shed on the left and second gate on the right behind it, women\'s quarters on a U plan with the kitchen filling one arm, guest quarters on an L plan with a raised floor. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0005388) adds the bays of the guest quarters and of the rooms round the women\'s yard. A Korea Tourism text (ktriptips.com/kor/tourspot/1433369) names the fret of brick in the gables, the characters and doubled octagons on the store, the flower walls and the higher guest yard with its own small gate.',
    seen: 'yellow plaster, red rafters, low floors along the wings, bench in the yard, raised gate between low ranges.',
    estimated: 'one mapped outline gives place, heading and size of the women\'s quarters. All other ranges follow the text at guessed distances, as do heights, bays in metres, the higher yard and the walls. The kitchen has two bays in the arm and one behind the corner. The signs of brick suggest characters and do not copy them.', left: 'the inner servants\' range, the book room and the shelf under its own eaves beside the kitchen.',
  },
});
