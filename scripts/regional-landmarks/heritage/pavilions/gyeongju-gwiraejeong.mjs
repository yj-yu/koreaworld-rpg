// Gwiraejeong, Gyeongju: men's house of 1755 on a hexagon, floored hall in the front half, two heated rooms in the rear half, under a hip and gable roof.
// Documented: hexagonal plan cut into two trapezes, hall in front, square rooms with a closet and an entrance in the corners left over,
// round and square columns, floors of different height, two tiered brackets whose carving looks inwards, L shaped pond round the house.
// From the photograph: two bays in the front side, railed gallery on short posts, ochre base stones, papered doors with a round
// framed lattice in one leaf, stone slab bridge over the pond wall, standing rocks, tiled garden wall, pale crape myrtle.
import { wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { column } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { boulder } from '../halls-south/parts-rock.mjs';
import { tongue } from '../halls-south/parts-brackets.mjs';
import { prop, bush } from '../houses/parts-yard.mjs';
import { C, KHS, finish, floor, open, posts, quad, stair } from './parts-site.mjs';
import { paperDoors } from './parts-doors.mjs';
import { gyeja } from './parts-railing.mjs';
import { faces, hexRoof, hexagon } from './parts-hexroof.mjs';
import { nameBoard } from './parts-names.mjs';
import { pond } from './parts-pond.mjs';

const at = { lat: 36.048946, lon: 129.246141, ry: 0 };
const { k } = await open({ ...at, seed: 2052, wood: 'dark', tint: { timber: '#5f4b3d', timberDark: '#3c3029', red: '#5d4838', redDark: '#4a392c', green: '#554334', greenHi: '#8a745c', board: '#65503f', soffit: '#8d7c64' } });
const a = 2.9, S = 2 * a / Math.sqrt(3), YARD = 0.8, BASE = YARD + 0.36, F = BASE + 0.72, TOP = F + 2.3, plate = TOP + 0.42, A = a + 1.5, G = 0.78, WALL = '#d9cdb2', PAPER = '#e9e6dc';
const V = hexagon(a), O = hexagon(a + G), ring = (P, y) => P.map(([x, z]) => [x, y, z]), sides = faces(k);

// ---- yard over the pond, base of long stones ---------------------------------------------------------------------------
const yx = 7.7, yz0 = -6, yz1 = 5.6;
terrace(k, -yx, yx, yz0, yz1, YARD, { bottom: 0, faces: 'swe', size: 0.75, row: 0.3, hex: '#a09786', top: '#b9aa8c', deep: 3, amt: 0.26, cope: 0.16, copeHex: '#aaa190' });
const bs = hexagon(a + 0.55);
sides.forEach(f => { const L = (a + 0.55) / Math.sqrt(3); stoneFace(f, -L, L, YARD - 0.1, BASE, a + 0.55, { size: 1.05, row: 0.4, dressed: true, hex: '#c3a578', deep: 0, joint: '#8a7452' }); });
k.poly(ring(bs, BASE), '#b7a27c');

// ---- floor: hall in front, gallery on the three front sides -----------------------------------------------------------------
const plank = '#7e6853', inFront = [V[4], V[5], V[0], V[1]];
k.poly([[-S, F, 0], [-S / 2, F, a], [S / 2, F, a], [S, F, 0]], plank);
for (let i = 1; i < 8; i++) { const z = a * i / 8, x = S - z / Math.sqrt(3); floor(k, -x, x, z - 0.011, z + 0.011, F + 0.005, '#463729'); }
for (const i of [5, 0, 1]) { // the gallery lies one board lower than the hall
  const f = sides[i], L0 = a / Math.sqrt(3), L1 = (a + G) / Math.sqrt(3), y = F - 0.1;
  f.poly([[-L1, y, a + G], [L1, y, a + G], [L0, y, a], [-L0, y, a]], f.v('#86705a', 0.05)); quad(f, -L0, L0, y, F, a + 0.002, C.timberDark);
  f.box(-L1, L1, y - 0.2, y - 0.002, a + G - 0.12, a + G, C.timber, { skip: 't' }); f.box(-L0, L0, F - 0.32, F - 0.1, a - 0.1, a + 0.06, C.timber, { skip: 't' });
  quad(f, -L0, L0, BASE, F - 0.2, a - 0.5, '#1f1914');
  for (const u of [-0.55, 0, 0.55]) { f.box(u * L1 * 1.5 - 0.06, u * L1 * 1.5 + 0.06, BASE - 0.05, y - 0.18, a + G - 0.18, a + G - 0.06, C.timber, { skip: 'tb' }); f.beam([u * L1 * 1.5, y - 0.16, a - 0.1], [u * L1 * 1.5, y - 0.16, a + G + 0.05], 0.12, 0.14, C.timber); }
}
const gx = O[1][0], cut = (x, z) => [x, z];
gyeja(k, [cut(-gx, 0), O[5], O[0], cut(gx, 0)], F - 0.1, { c: '#594639', board: '#65503f', gap: 0.52, apron: 0.1, hole: '#2a211b' });

// ---- columns, beams, brackets ------------------------------------------------------------------------------------------------
const round_ = [V[5], [0, a], V[0]], square = [V[1], V[2], [0, -a], V[3], V[4]];
for (const [x, z] of round_) column(k, x, z, BASE, TOP - BASE, { r: 0.17, foot: 0.24, stone: '#a59f92' });
for (const [x, z] of square) column(k, x, z, BASE, TOP - BASE, { r: 0.15, foot: 0.22, square: true, stone: '#a59f92' });
sides.forEach((f, i) => {
  const L = a / Math.sqrt(3), mids = i === 0 || i === 3 ? [-L, 0, L] : [-L, L];
  f.beam([-L - 0.12, TOP - 0.16, a], [L + 0.12, TOP - 0.16, a], 0.18, 0.32, C.timber, { ends: 'both' });
  for (const q of [1, -1]) { const P = [[-L, TOP, a + q * 0.03], [L, TOP, a + q * 0.03], [L, plate, a + q * 0.03], [-L, plate, a + q * 0.03]]; f.poly(q > 0 ? P : P.reverse(), f.v('#6d5846', 0.04)); }
  f.beam([-L - 0.1, plate + 0.1, a], [L + 0.1, plate + 0.1, a], 0.22, 0.26, C.timber, { ends: 'both' });
  for (const x of mids) { // blunt outside, carved tongues inside
    f.box(x - 0.17, x + 0.17, TOP, TOP + 0.15, a - 0.17, a + 0.17, C.timber, { skip: 't', low: 0.6 }); f.box(x - 0.07, x + 0.07, TOP + 0.15, plate, a, a + 0.34, '#6d5846', { skip: 'nt', low: 0.6 });
    if (i < 2 || i > 4) tongue(f.at(x, a, Math.PI), 0, TOP + 0.24, 0, 0.6, -0.12, { c: '#77614d', h: 0.2, n: 3 });
  }
  for (const u of [-0.5, 0.5]) f.box(u * L - 0.09, u * L + 0.09, TOP, plate, a - 0.05, a + 0.1, '#77614d', { skip: 'tn', low: 0.7 });
});
hexRoof(k, { A, a, g: 1.42, eave: plate + 0.24, rise: 2.05, plate, lift: 0.5, gable: '#6d5947' });
k.poly(ring(V, plate + 0.22).reverse(), '#a8977a'); // boarded ceiling under the roof frame
for (const z of [0.9, 1.9]) k.beam([-S + z / 1.732, plate + 0.1, z], [S - z / 1.732, plate + 0.1, z], 0.16, 0.2, C.timber, { ends: '', top: false });
k.beam([0, TOP - 0.02, 0], [0, TOP - 0.02, a], 0.26, 0.34, C.timber, { ends: '', top: false }); k.beam([-S, TOP - 0.1, 0], [S, TOP - 0.1, 0], 0.22, 0.3, C.timber, { ends: '' });

// ---- rooms: doors to the hall, one leaf with a round framed lattice; plaster on the three sides behind -------------------------
const hi = TOP - 0.24, w = S / 2, leaf = { top: 1.9, wood: '#5f4b3d', paper: PAPER, over: WALL };
for (const s of [1, -1]) {
  k.box(s * w - 0.08, s * w + 0.08, F, hi, -0.08, 0.08, C.timber, { skip: 'tb' });
  paperDoors(k, Math.min(0, s * w) + 0.08, Math.max(0, s * w) - 0.08, F, hi, { ...leaf, n: 2, kind: 'grid', foot: 0, lit: s > 0 });
  const p = s * w * 0.72, q = 0.36, y = F + 1.05, oct = r => Array.from({ length: 8 }, (_, j) => [p + r * Math.cos((j + 0.5) * Math.PI / 4), y + r * Math.sin((j + 0.5) * Math.PI / 4), 0]);
  k.box(p - q, p + q, F + 0.14, F + 1.84, 0.07, 0.1, PAPER, { skip: 'n' }); k.at(0, 0.108).poly(oct(0.27), C.timber); k.at(0, 0.112).poly(oct(0.225), '#c9bd9f');
  for (let j = -2; j <= 2; j++) { const h = Math.sqrt(0.2 ** 2 - (j * 0.075) ** 2); quad(k, p + j * 0.075 - 0.009, p + j * 0.075 + 0.009, y - h, y + h, 0.116, C.timber); quad(k, p - h, p + h, y + j * 0.075 - 0.009, y + j * 0.075 + 0.009, 0.118, C.timber); }
  panel(k, Math.min(s * w, s * S) + 0.12, Math.max(s * w, s * S) - 0.12, F, hi, { t: 'plank', n: 1, sill: 0.08, side: 0.22, top: 0.82, leaf: '#6b5543', fill: WALL });
}
const L = a / Math.sqrt(3), small = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.34, side: 0.5, top: 0.74, paper: '#ddd5bf', fill: WALL };
for (const i of [2, 3, 4]) {
  const f = sides[i]; stoneFace(f, -L, L, BASE - 0.05, F - 0.06, a - 0.03, { size: 0.5, row: 0.3, hex: '#a89b84', deep: 0 });
  if (i === 3) { panel(f.at(0, a), -L + 0.13, -0.13, F, hi, small); panel(f.at(0, a), 0.13, L - 0.13, F, hi, { ...small, lit: true }); quad(f, -0.6, -0.25, BASE, BASE + 0.4, a + 0.03, '#191411'); }
  else panel(f.at(0, a), -L + 0.13, L - 0.13, F, hi, i === 2 ? { t: 'plank', n: 1, sill: 0.1, side: 1.15, top: 0.78, leaf: '#6b5543', fill: WALL } : { t: 'wall', fill: WALL, rails: [0.36, 0.72], posts: 2 });
}
nameBoard(k, '歸來亭', { x: -0.75, y: TOP - 0.14, z: a + 0.4, size: 0.36, lean: 0.24, ground: '#4a3b30', ink: '#ded6c2', rim: '#3a2e26' });
for (const s of [1, -1]) prop(k, [s * (A * 1.155 - 0.55), 0], [s * (A * 1.155 - 0.35), plate + 0.35, 0], YARD, { r: 0.075, hex: '#5f4b3d' });

// ---- pond on two sides, bridge, rocks, garden wall -------------------------------------------------------------------------------
pond(k, [[-yx - 3, yz1], [yx, yz1], [yx, yz1 + 4.2], [-yx - 3, yz1 + 4.2]], { water: 0.14, bank: [1, 2, 3], hex: '#55694c', leaves: 34 });
pond(k, [[-yx - 3, -2.8], [-yx, -2.8], [-yx, yz1], [-yx - 3, yz1]], { water: 0.14, bank: [0, 3], hex: '#55694c', leaves: 8 });
const bridge = [yz1 - 0.3, yz1 + 4.9], n = 4;
for (const s of [1, -1]) for (let i = 0; i < n; i++) k.box(s > 0 ? 0.015 : -0.85, s > 0 ? 0.85 : -0.015, YARD - 0.2, YARD + 0.03, bridge[0] + (bridge[1] - bridge[0]) * i / n, bridge[0] + (bridge[1] - bridge[0]) * (i + 1) / n - 0.02, '#c9c5ba', { skip: '', amt: 0.08 });
for (const z of [yz1 + 1.4, yz1 + 2.9]) k.box(-0.8, 0.8, -1, YARD - 0.2, z - 0.16, z + 0.16, '#a59f92', { skip: 'b' });
k.box(-0.95, 0.95, -1, YARD - 0.2, bridge[1] - 0.5, bridge[1] - 0.02, '#a59f92', { skip: 'bt' });
const down = stair(k, { x: 0, z: bridge[1] - 0.02, w: 1.7, y1: YARD - 0.16, y0: -0.02, rise: 0.2, tread: 0.32, hex: '#bdb8ab' }), into = stair(k, { x: 0, z: a + G + 0.02, w: 1.3, y1: F - 0.4, y0: YARD, rise: 0.24, tread: 0.34, hex: '#aaa190' });
for (const [x, z, h, i] of [[-4.6, 4.3, 0.85, 3], [4.7, 4.4, 0.95, 4]]) { boulder(k, x, YARD + h * 0.7, z, 0.42, h, 0.36, '#6f6c68', i, { nu: 8, nv: 6 }); boulder(k, x + 0.5, YARD + 0.08, z + 0.25, 0.4, 0.24, 0.32, '#8b867c', i + 6, { nu: 6, nv: 3 }); }
[[-5.6, 4.5, 0.55], [-3.1, 4.7, 0.42], [3.2, 4.8, 0.36], [6, 2.6, 0.6]].forEach(([x, z, r], i) => bush(k, x, z, YARD, r, { seed: i + 1, sub: 1 }));
for (const t of [0.3, 2.4, 4.5]) { k.beam([5.9, YARD - 0.2, 0.8], [5.9 + 0.8 * Math.cos(t), YARD + 2.1, 0.8 + 0.8 * Math.sin(t)], 0.1, 0.1, '#a88f74', { ends: '' }); bush(k, 5.9 + 0.8 * Math.cos(t), 0.8 + 0.8 * Math.sin(t), YARD + 2, 0.95, { seed: 9 + Math.round(t), sub: 1, shadeHex: '#4d6a3a', midHex: '#7f9a62', sunHex: '#e6ead8' }); }
const wall = [[yx - 0.3, yz1 - 1.2], [yx - 0.3, -1], [yx - 0.3, yz0 + 0.3], [0, yz0 + 0.3], [-yx + 0.3, yz0 + 0.3], [-yx + 0.3, -3]].map(([x, z]) => [x, z, YARD]);
tiledWall(k, wall, { h: 1.65, seg: 2.6, body: '#a8906c' });

const half = (P, h, low) => ({ pts: P, h, ...(low != null && { low }) });
await finish(k, {
  id: 'gyeongju-gwiraejeong', name: '경주 귀래정', en: 'Gwiraejeong Pavilion, Gyeongju', gu: '경주', enGu: 'Gyeongju', ...at,
  footprint: [[-yx - 4.3, -6.3], [yx + 1.3, -6.3], [yx + 1.3, 12.2], [-yx - 4.3, 12.2]],
  coll: [[-yx, yx, yz0, yz1, YARD], half(bs, BASE), half([O[4], O[5], O[0], O[1]], F - 0.1), half(inFront, F), half([V[1], V[2], V[3], V[4]], TOP), ...posts(round_, TOP, 0.17), [-0.85, 0.85, ...bridge, YARD + 0.03, null, YARD - 0.2], ...down, ...into,
    [yx - 0.55, yx - 0.05, yz0, yz1 - 1.2, YARD + 1.6], [-yx, yx, yz0, yz0 + 0.55, YARD + 1.6], [-yx + 0.05, -yx + 0.55, yz0, -3, YARD + 1.6], ...posts([[-4.6, 4.3], [4.7, 4.4]], YARD + 1.4, 0.35)],
  notes: `Pavilion modelled from the ${KHS('Treasure 2052, 12-0020520000000-37')}: hexagonal plan shared out between hall, heated rooms and closets, round and square columns, floors of different height, hip and gable roof over the hexagon. Date of 1755 and the L shaped pond follow the heritage wiki of the Academy of Korean Studies (dh.aks.ac.kr); the split into two trapezes, the two square rooms, the corners left over and the brackets that are blunt outside and carved inside follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0002836). Two bays of the front side, railing, doors with a framed lattice, base stones, slab bridge, standing rocks, garden wall and flowering tree are read from the one official photograph. No outline is mapped: the model stands on the official point and faces the road to the south. Estimated: side of 3.35 m, all heights, slopes of the roof, walls behind, ceiling, size of yard and pond, strokes on the board. The game's ground cannot be dug, so the yard stands 0.8 m above it.`,
});
