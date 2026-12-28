// Eo Myeonggi house at Sampo-ri, Goseong on the east coast, about 1750: one deep house for man and beast.
// Documented: L plan on a slope, mill on the left, servants' range on the right, shed behind; all rooms under one roof, 4 by 3 bays in three rows,
// wide kitchen on the left with the cow shed pushed out before it, a roofed gap between the two that holds the rice chest at the back, guest
// rooms in a row down the right side, storage above the ceilings. The Encyclopedia of Korean Culture (E0003727) adds five purlins, single eaves
// of tile over house and shed alike, the loft over the cow shed, a store of 3 bays behind that faces east; the wiki of the Academy of Korean
// Studies the floor along the whole front row and hipped and gabled roofs.
// From photographs: weathered boards, ochre plaster, white leaves folded back beside dark openings, a long base of squared stones in two steps,
// the open corner on the right, heavy tile ends in white mortar, small doors of old boards.
// Mapped: one outline of 16 by 14.5 m that fits the house with its eaves.
import { bush } from '../houses/parts-yard.mjs';
import { base, compound, flight, publish, yardWall, quad, C } from '../houses2/parts-site.mjs';
import { palette } from '../houses2/parts-fills.mjs';
import { jar, tree } from '../houses2/parts-garden.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { house, hp, treads } from './parts-house.mjs';
import { openLeaves } from './parts-panels.mjs';
import { logs, post } from './parts-yard.mjs';

const at = { lat: 38.314794, lon: 128.517864, ry: -0.6013 };
const s = compound({ ...at, seed: 131, wood: 'dark', tint: { timber: '#7a5b3f', timberDark: '#4d3826', board: '#86694a', red: '#8b6746', greenHi: '#ab8660' } }), { k } = s;
const CLAY = '#cda06a', q = palette({ wood: '#644a34', white: CLAY, dark: '#523c2a', board: '#8a6d4d' }), over = CLAY, zone = CLAY, plain = q.bare({ rails: [0.4] }), rock = { size: 1.15, row: 0.3, hex: '#b3a084', amt: 0.13, top: '#bfa787', step: '#a59a88', joint: '#75664f' };
const white = u => openLeaves({ wood: '#644a34', wall: CLAY, w: 1.45, h: 1.75, ear: 0.68, ...u });

// ---- the house: kitchen, main room, hall, guest rooms down the right side --------------------------------------------------
const Y = 0.85, bx = [3.7, 3.25, 3.25, 3.3], main = wing(s, { x: 0.05, z: -2.3, y: Y, up: 0.4, H: 2.75, zone, r: 0.15, bx, bz: [2.6, 2.8, 2.3], over: 1.2, rise: 3, mortar: 'se', look: { lift: 0.5, course: 0.42, rear: 0.8, rafters: 0.55, gable: '#a07a52' }, porch: { s: [3, 3] },
  s: [null, white(), white({ w: 1.7 }), q.window({ w: 1.6, h: 1.55, sill: 0.35, cols: 8, rows: 5, lit: true })], n: [plain, q.board({ door: true, over }), q.window({ w: 0.8, h: 0.7 }), q.board({ door: true, vent: 0.2, over })], e: [q.window({ w: 1, h: 1.4, sill: 0.4, cols: 4, rows: 4, lit: true }), q.window({ w: 1, h: 1.4, sill: 0.4, cols: 4, rows: 4 }), null], w: [q.board({ over }), q.board({ door: true, over }), q.board({ over })] });
{ // sill of the floor behind the leaves and the low walls of the corner room
  const f = main.f, P = main.S.s.P; for (const i of [1, 2]) { quad(f, P[i] + 0.12, P[i + 1] - 0.12, Y, Y + 0.36, main.Z + 0.06, '#80654a'); f.box(P[i], P[i + 1], Y + 0.3, Y + 0.42, main.Z, main.Z + 0.34, '#8a6d4d', { skip: 'n' }); }
  for (const z of [main.Z - 2.3 + 0.8, main.Z - 0.1]) post(f, main.X - 0.02, z, Y, main.top, { r: 0.1 });
}

// ---- cow shed with its loft before the kitchen, the roofed gap between them holds the kitchen door ----------------------------
const shed = wing(s, { x: -4.85, z: 3.8, turn: -hp, y: 0.45, up: 0.05, H: 2.95, zone, r: 0.14, bx: [1.5, 3.2], bz: [3.7], ends: ['joint', 'hip'], out: [3.4, 1.05], over: 1.05, rise: 1.95, mortar: 'se', into: [main], solid: false, look: { lift: 0.46, course: 0.42, rear: 0.42, rafters: 0.55, split: 0.5, gable: '#a07a52' },
  s: [q.board({ over }), q.board({ width: 0.4 })], e: [q.board({ width: 0.4 })], n: [q.board({ door: true, width: 0.4 }), null] });
{
  const f = shed.f, X = shed.X, Z = shed.Z; s.block(f, -X + 1.5, X, -Z, Z, shed.plate); s.block(f, -X, -X + 1.5, 0, Z, shed.plate); // the gap opens to the yard, its far half holds the rice chest
  for (const [turn, half, d] of [[0, X, Z], [1, Z, X], [2, X, Z]]) { const g = f.at(0, 0, turn * hp), a = turn === 0 ? -half + 1.6 : -half; g.box(a, turn === 2 ? half - 1.5 : half, 1.85, 2, d - 0.02, d + 0.13, C.timber, { skip: 'n' }); }
  q.leaves({ n: 2 })(f.at(-X + 0.75, 0, Math.PI).at(0, 0.35), -0.7, 0.7, 0.47, 2.6); q.board({ door: true, width: 0.34 })(main.f.at(0, main.Z - 0.02), main.S.s.P[0] + 2.3, main.S.s.P[1] - 0.14, Y, Y + 2.2); quad(main.f, main.S.s.P[0], main.S.s.P[1] - 0.12, Y + 2.2, main.top - 0.3, main.Z - 0.03, CLAY); quad(main.f, main.S.s.P[0], main.S.s.P[0] + 2.3, Y, Y + 2.2, main.Z - 0.03, CLAY);
  for (const [x, w] of [[0.9, 0.5], [2, 0.5]]) { const g = f.at(0, 0, Math.PI); quad(g, -x - w / 2, -x + w / 2, 2.2, 2.65, Z + 0.09, '#2b231b'); for (let i = 1; i < 4; i++) quad(g, -x - w / 2 + w * i / 4 - 0.02, -x - w / 2 + w * i / 4 + 0.02, 2.2, 2.65, Z + 0.1, '#644a34'); }
}
base(s, k, -7.5, 7.7, -7, 2.5, Y, { faces: 'swe', ...rock }); base(s, k, -2.2, 8.1, 2.5, 3.25, 0.38, { faces: 'se', ...rock }); base(s, k, -7.3, -2.2, 2.5, 6.8, 0.45, { faces: 'swe', ...rock });
flight(s, k.at(0.1, 3.25), 1.3, 0.38, 0, { hex: rock.step }); k.box(-0.55, 0.75, 0.3, 0.62, 2.5, 2.9, rock.step, { amt: 0.12 }); treads(main, [-1.4, 1.9], { d: 0.42, h: 0.2, L: 1.2, hex: '#a49a8b' });

// ---- mill on the left, servants' range on the right, store of three bays behind ------------------------------------------------
const low = { y: 0.25, up: 0.05, zone, over: 0.9, rock: { ...rock, size: 1.8 }, faces: 's', m: [0.4, 0.4, 0.7, 0.4], spare: true, ends: ['gable', 'gable'], out: [0.65, 0.65], rise: 1.45 };
house(s, { ...low, x: -13, z: -3.6, turn: hp, H: 2.2, bx: [2.4, 2.4], bz: [2.6], s: [q.board({ door: true, width: 0.45 }), q.board({ vent: 0.45, width: 0.45 })], n: [q.board({ over })], e: [q.board({ over })], w: [q.board({ vent: 0.3, over })] });
const range = house(s, { ...low, x: 13.4, z: -0.6, turn: -hp, H: 2.3, bx: [2.3, 2.3, 2.3], bz: [2.6], s: [q.door({ w: 1, h: 1.55, lit: true, cols: 4 }), q.door({ w: 1, h: 1.55, cols: 4 }), q.board({ door: true, over })], n: [plain, q.window({ w: 0.7, h: 0.6, cols: 4 }), plain], e: [plain], w: [q.board({ over })] });
logs(range.f, -3.2, -1.2, 0.26, 0.7, range.Z + 0.6);
house(s, { ...low, x: -4, z: -13.2, turn: hp, H: 2.4, bx: [2.4, 2.4, 2.4], bz: [2.7], s: [q.board({ door: true, over }), q.board({ vent: 0.3, over }), q.board({ door: true, over })], n: [q.board({ over })], e: [q.board({ over })], w: [q.board({ over })] });

// ---- jars behind the kitchen, low stone wall towards the hill, fruit trees ------------------------------------------------------
for (let i = 0; i < 9; i++) jar(k, 0.4 + (i % 5) * 0.95, -9.4 - Math.floor(i / 5) * 0.9, 0.02, 0.32 + 0.07 * ((i * 3) % 4), i % 2 ? '#3f2f28' : '#4f3a2d');
yardWall(s, [[15.6, 4.6], [15.6, -17.4], [-9, -17.4], [-15.4, -13], [-15.4, -7.2]], { h: 1.35, body: '#a98c63', stone: '#93866f', coarse: 7, courses: 0, front: 1, foot: 0.7 });
tree(k, 6.4, -14, 6, 1.8, { seed: 3 }); tree(k, 11.6, -10.6, 5.4, 1.6, { seed: 7 }); for (const [x, z, r] of [[10.2, 3.4, 0.9], [11.4, 5.2, 0.7], [-9.6, 1.6, 0.8], [9.8, -14.8, 0.8]]) bush(k, x, z, 0, r, { seed: x + 40 });

await publish(k, {
  id: 'goseong-eomyeonggi-house', name: '고성 어명기 고택', en: 'Eo Myeonggi House, Goseong', gu: '고성', enGu: 'Goseong', ...at, code: '18-0001310000000-32', level: 18.3,
  footprint: [[-16, -13.4], [-9.2, -18], [16.2, -18], [16.2, 5.2], [11, 8], [-7.6, 7.6], [-15.4, 1]], coll: s.coll,
  notes: {
    documented: 'L plan of 4 by 3 bays in three rows under one roof, kitchen on the left with the cow shed pushed out before it, a roofed gap between them, guest rooms down the right side, mill on the left, servants\' range on the right, shed behind. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0003727) adds the loft over the cow shed, single eaves of tile over both and the store of three bays behind, facing east.',
    seen: 'weathered boards, ochre plaster, white leaves folded back beside dark openings, base of squared stones in two steps, open corner on the right, white mortar at the tile ends.',
    estimated: 'one mapped outline gives place, heading and size of the house. Mill, servants\' range and store stand on the sides the record names, their bays (except the store), distances and gabled roofs are a guess, as are heights, the wall and the trees.', left: 'the rooms, the rice chest and the storage under the roof cannot be seen from outside.',
  },
});
