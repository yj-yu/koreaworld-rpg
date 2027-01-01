// Gwangajeong, Yangdong village, Gyeongju: house of about 1514 on a hillside, built round a square yard, with a long front range that ends in
// an open raised floor.
// Documented: men's range of four bays to the left of the middle gate (rooms, then a floored hall open to the front with the name board),
// rooms and kitchen to the right of it, women's range round three sides of the yard with a floored hall of three bays by two at the back,
// gable roofs, plain frame with square columns but round ones at the raised floor, railing round room and hall, bars over a kitchen door.
// From the photographs: board covered west gable, long roof over the front, white plaster with board shutters, stone base that grows with the fall
// of the hill, posts of the raised floor on a lower terrace, board wall at the west end, inner yard with white walls.
import { hall } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { gableTimbers, range as roofRange } from '../houses/parts-range.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { C, KHS, finish, floor, lines, open, posts, quad, slab, stair } from './parts-site.mjs';
import { ceiling } from './parts-frame.mjs';
import { barred, boardWall } from './parts-doors.mjs';
import { gyeja } from './parts-railing.mjs';
import { nameBoard } from './parts-names.mjs';

const at = { lat: 35.999428, lon: 129.252007, ry: 0.6442 };
const { k, sea } = await open({ ...at, seed: 442, wood: 'dark', tint: { timber: '#6d5745', timberDark: '#483a2e', red: '#735c48', redDark: '#5a4738', green: '#65513f', greenHi: '#98836a', board: '#8b7055', soffit: '#a08f72', tile: '#54564f', tileHi: '#878a80' } });
const WHITE = '#e4dfd2', LEAF = '#5c4838', FLOOR = '#85705a', B = 2.28, X = 4.5 * B, T = 0.3, F = T + 0.42, LOW = -0.65, r = 0.13, H = 2.35, over = 0.95;
const zc = 4.45, Z = 1.35, rc = -4.4, RZ = 1.8, RX = 5.85, wl = -4.15, wr = 5.15, W = 1.35, YARD_ = [wl + W, wr - W, rc + RZ, zc - Z]; // front range, rear range, side ranges, inner yard

const stone = { size: 0.62, row: 0.29, hex: '#a8947a', joint: '#76664f', amt: 0.26 };
const shut = { t: 'plank', n: 2, sill: 0.36, side: 0.36, top: 0.8, leaf: LEAF, fill: WHITE }, wall = { t: 'wall', fill: WHITE, rails: [0.36], posts: 1 }, tiny = { t: 'plank', n: 1, sill: 0.5, side: 0.78, top: 0.8, leaf: LEAF, fill: WHITE }, door = { t: 'plank', n: 2, sill: 0.12, side: 0.5, top: 0.84, leaf: LEAF, fill: WHITE }, latt = { t: 'window', n: 2, kind: 'straight', sill: 0.3, side: 0.5, top: 0.78, foot: 0, paper: '#ddd3ba', leaf: LEAF, fill: WHITE };
const dark = { rows: 2, rafters: 0.86, course: 0.57, lift: 0.22 };

// ---- front range: hall 2, rooms 2, gate 1, rooms and kitchen 4 -------------------------------------------------------------
const fk = k.at(0, zc), h = hall(fk, { bx: Array(9).fill(B), bz: [2 * Z], y: F - 0.05, H, B: 0.16, r, zone: WHITE, over, foot: 0.05, stone: null, square: true, skipCol: i => i < 3, roofing: null,
  fill: { s: [null, null, shut, { ...shut, lit: true }, null, tiny, shut, tiny, wall], n: [wall, null, door, wall, null, latt, latt, null, null], e: [{ ...wall, posts: 2 }] } });
const front = roofRange(fk, { a: -X - over, b: X + over, ends: ['gable', 'gable'], Z, over, end: over, plate: h.plate, rise: 1.5, ...dark });
eaveTiles(fk, { EX: X + over, EZ: front.EZ, eave: front.eave, lift: 0.22 }, { sides: 's', hex: '#a5a498', pitch: 0.57 });
ceiling(fk, h, { rise: 1.5, span: [-X, -X + 2 * B], wood: '#5f4d3d', plaster: '#d3c7ad', pitch: 0.75 });
for (const s of [1, -1]) gableTimbers(fk.at(s * (X + over - 0.24), 0, s * Math.PI / 2), { Z: Z + 0.2, plate: h.plate - 0.05, ridge: front.ridge, out: 0.05, hex: C.timber, size: 0.12, collar: 0.4 });

// raised floor: round posts through the floor, standing on a terrace below
const xw = -X, xe = -X + 2 * B, xr = -X + 4 * B, zs = zc + Z, G = 0.66, stand = [[xw, zs], [xw + B, zs], [xe, zs], [xw, zc - Z], [xw + B, zc - Z]];
terrace(k, xw - 1.5, xr + 0.4, zc - Z - 0.6, zs + 1.6, LOW, { bottom: -1.9, faces: 'sew', ...stone, top: '#b3a182', deep: 3 });
for (const [x, z] of stand) { k.cyl(x, z, LOW - 0.1, LOW + 0.3, 0.3, 0.24, 7, '#a59a86', { cap: true, low: 0.75 }); k.cyl(x, z, LOW + 0.29, F + H - 0.05, 0.16, 0.145, 8, C.timber, { low: 0.75 }); }
stoneFace(k.at(0, zs - 0.12), xe + 0.05, xr + 0.05, LOW, F - 0.18, 0, { ...stone, deep: 0 }); stoneFace(k.at(xe, zc, -Math.PI / 2), -Z, Z - 0.1, LOW, F - 0.18, 0, { ...stone, deep: 0 }); // base behind the open posts
deck(k, [xw - G, xe], [zc - Z, zs + G], F, { hex: FLOOR, gap: 0.62 }); deck(k, [xe, xr], [zs, zs + G], F, { hex: FLOOR, gap: 0.62 });
for (let i = 0; i < 5; i++) k.beam([xw + B * i, F - 0.28, zs - 0.4], [xw + B * i, F - 0.28, zs + G + 0.08], 0.15, 0.2, C.timber, { ends: 'both' });
for (const z of [zc - Z, zc, zs]) k.beam([xw + 0.4, F - 0.28, z], [xw - G - 0.08, F - 0.28, z], 0.15, 0.2, C.timber, { ends: 'both' });
gyeja(k, [[xw - G, zc - Z], [xw - G, zs + G], [xr, zs + G]], F, { c: '#6d5745', board: '#7d6752', gap: 0.92, apron: 0.18 });
{ // end wall: boards with a hinged window in the front two thirds, closed boards behind; the rear wall is boarded too
  const f = k.at(xw, zc, -Math.PI / 2), hi = h.top - 0.34;
  for (const [a, b] of [[-Z + 0.12, -0.45]]) boardWall(f, a, b, F, hi, { hex: '#7b634d', board: 0.28 });
  const g = k.at(0, zc - Z, Math.PI); for (const i of [0, 1]) panel(g, -xw - B * (i + 1) + 0.15, -xw - B * i - 0.15, F, hi, { t: 'plank', n: 2, sill: 0.3, side: 0.5, top: 0.8, leaf: LEAF, fill: '#7b634d', over: '#7b634d' });
}
{ const f = k.at(xe, zc, -Math.PI / 2); panel(f, -Z + 0.1, Z - 0.1, F, h.top - 0.2, { t: 'door', n: 4, kind: 'straight', side: 0.14, foot: 0.24, top: 0.84, leaf: '#6b5543', paper: '#ddd3ba', fill: WHITE }); }
nameBoard(k, '觀稼亭', { x: xw + 1.5 * B, y: h.top - 0.62, z: zs + 0.18, size: 0.42, lean: 0.24, ground: '#3d342c', ink: '#ded6c2', rim: '#54463a' });

// base of the gate and of the right part, following the fall of the ground
stoneFace(k.at(0, zs + 0.55), xr + 0.05, X + 0.6, -1.5, T, 0, stone); floor(k, xr, X + 0.6, zc - Z, zs + 0.55, T, '#b3a182');
stoneFace(k.at(X + 0.6, zc - 0.2, Math.PI / 2), -Z - 0.75, Z + 0.2, -1.2, T, 0, stone); quad(k, xr, X, T, F, zs - 0.01, '#94836b');
{ // gate: board leaves standing open, lintel, passage
  for (const s of [1, -1]) k.at(s * (B / 2 - 0.12), zs - 0.05, s > 0 ? 1.25 : -1.25).box(s > 0 ? -0.95 : 0, s > 0 ? 0 : 0.95, T + 0.08, T + 2.1, -0.03, 0.03, '#4c5557', { skip: '' });
  k.box(-B / 2, B / 2, T + 2.12, T + 2.26, zs - 0.08, zs + 0.08, C.timber, { skip: 'ew' }); quad(k, -B / 2, B / 2, T + 2.26, h.top, zs, WHITE); barred(k.at(0, zc - Z, Math.PI), -B / 2 + 0.12, B / 2 - 0.12, F + 1.75, h.top - 0.34, { wood: C.timber, step: 0.2 });
  for (const s of [1, -1]) { const x = s * B / 2; k.at(x, zc, -s * Math.PI / 2).poly([[-Z, T, 0.02], [Z, T, 0.02], [Z, h.top, 0.02], [-Z, h.top, 0.02]], WHITE); }
}
const gate = stair(k, { x: 0.2, z: zs + 0.55, w: 2.5, y1: T - 0.17, y0: -1.75, rise: 0.19, tread: 0.32, hex: '#ab9a80' });

// ---- women's range: hall of three bays by two behind the yard, rooms at both ends, side ranges ------------------------------------
const mx = (wl + wr) / 2, rk = k.at(mx, rc), rb = [2.3, 2.38, 2.34, 2.38, 2.3], RF = F + 0.12, g = hall(rk, { bx: rb, bz: [RZ, RZ], y: RF - 0.05, H: H + 0.3, B: 0.18, r: 0.14, zone: WHITE, over: 0.95, foot: 0.05, stone: null, square: true, roofing: null, fill: { n: [wall, tiny, shut, tiny, wall], e: [tiny, wall], w: [wall, tiny] } });
const rise = 1.85, rear = roofRange(rk, { a: -g.X - 0.9, b: g.X + 0.9, ends: ['gable', 'gable'], Z: RZ, over: 0.95, end: 0.9, plate: g.plate, rise, ...dark });
ceiling(rk, g, { rise, span: [-g.X + rb[0], g.X - rb[4]], wood: '#5f4d3d', plaster: '#d3c7ad', pitch: 0.85 });
deck(k, [mx - g.X + rb[0], mx + g.X - rb[4]], [rc - RZ, rc + RZ + 0.1], RF, { hex: FLOOR, gap: 0.62 });
for (const s of [1, -1]) for (const z of [-1, 1]) panel(rk.at(s * (g.X - rb[0]), z * RZ / 2, -s * Math.PI / 2), -RZ / 2 + 0.12, RZ / 2 - 0.12, RF, g.top - 0.2, { t: 'door', n: 2, kind: 'straight', side: 0.35, foot: 0.24, top: 0.76, leaf: '#6b5543', paper: '#ddd3ba', fill: WHITE, lit: s < 0 && z > 0 });
for (const x of lines(rb).slice(2, 4)) rk.beam([x, g.top + 0.02, -RZ], [x, g.top + 0.02, RZ], 0.26, 0.34, '#77614d', { ends: '' });
for (const s of [1, -1]) gableTimbers(rk.at(s * (g.X + 0.66), 0, s * Math.PI / 2), { Z: RZ, plate: g.plate - 0.05, ridge: rear.ridge, out: 0.05, hex: C.timber, size: 0.12, collar: 0.4 });

const D = zc - Z - (rc + RZ), mz = (zc - Z + rc + RZ) / 2, bays = Array(3).fill(D / 3);
for (const [x, s] of [[wl, 1], [wr, -1]]) { // s: side of the yard
  const w = k.at(x, mz, Math.PI / 2), yardSide = s > 0 ? [latt, { ...door, sill: 0.1 }, latt] : [door, null, latt], outer = s > 0 ? [tiny, wall, shut] : [wall, tiny, wall];
  const q = hall(w, { bx: bays, bz: [W, W], y: F - 0.05, H, B: 0.16, r, zone: WHITE, over: 0.85, foot: 0.05, stone: null, square: true, roofing: null, skipCol: i => i === 0 || i === 3, fill: s > 0 ? { s: yardSide, n: outer } : { n: yardSide, s: outer } });
  const reach = D / 2 + 1.3, z0 = mz; roofRange(w, { a: -reach, b: reach, ends: ['joint', 'joint'], Z: W, over: 0.85, plate: q.plate, rise: 1.4, ...dark, clip: (u, y) => { const z = z0 - u; return y > Math.max(front.at(z - zc) * (Math.abs(z - zc) < front.EZ), rear.at(z - rc) * (Math.abs(z - rc) < rear.EZ)) - 0.1; } });
  if (s < 0) { const f = w.at(0, -W, Math.PI); quad(f, -D / 6 + 0.12, D / 6 - 0.12, F, F + 2, -0.5, '#231c17'); barred(f, -D / 6 + 0.12, D / 6 - 0.12, F + 1.5, F + 2, { wood: C.timber, step: 0.15 }); } // kitchen with bars over its door
}
// bases of these ranges, inner yard
const [yx0, yx1, yz0, yz1] = YARD_, base = '#b3a182';
for (const [a, b, c, d] of [[mx - RX - 0.6, mx + RX + 0.6, rc - RZ - 0.7, yz0 + 0.55], [wl - W - 0.6, yx0 + 0.5, yz0 + 0.55, yz1], [yx1 - 0.5, wr + W + 0.6, yz0 + 0.55, yz1]]) terrace(k, a, b, c, d, T, { bottom: -0.35, faces: 'sewn', ...stone, size: 0.8, top: base, deep: 3.5 });
floor(k, yx0 + 0.5, yx1 - 0.5, yz0 + 0.55, yz1, 0.02, '#c9b48e'); k.box(yx0 + 0.5, yx1 - 0.5, 0.02, T, yz1 - 0.55, yz1, '#a8947a', { skip: 'bs', amt: 0.1 });
for (const [f, a, b] of [[k.at(0, rc + RZ), mx - g.X, mx + g.X], [k.at(0, rc - RZ, Math.PI), -mx - g.X, -mx + g.X], [k.at(wl - W, mz, -Math.PI / 2), -D / 2, D / 2], [k.at(wr + W, mz, Math.PI / 2), -D / 2, D / 2], [k.at(wl + W, mz, Math.PI / 2), -D / 2, D / 2], [k.at(wr - W, mz, -Math.PI / 2), -D / 2, D / 2], [k.at(0, zc - Z, Math.PI), -X, -B / 2], [k.at(0, zc - Z, Math.PI), B / 2, -xe]]) quad(f, a, b, T - 0.01, F + 0.14, -0.012, '#7c6d59');
const inStep = stair(k, { x: mx, z: rc + RZ + 0.15, w: 1.6, y1: RF - 0.27, y0: T, rise: 0.2, tread: 0.32, hex: '#ab9a80' });

oldTree(k, xw - 2.6, zs + 1.2, -1.6, { h: 6.8, r: 1.9, girth: 0.24, seed: 3, bark: '#7a5540', shadeHex: '#2d4722', midHex: '#496b30', sunHex: '#6f8d44' }); // pine by the west end
const box_ = (x, a, b, top) => [x - W, x + W, a, b, top];
await finish(k, {
  id: 'gyeongju-gwangajeong', name: '경주 양동 관가정', en: 'Gwangajeong House, Yangdong, Gyeongju', gu: '경주', enGu: 'Gyeongju', ...at,
  yard: { level: sea - 0.05, outline: [[-6.5, -9], [10, -9], [10, 1.5], [-6.5, 1.5]], edge: 0, reach: 11 },
  footprint: [[mx - RX - 1.1, rc - RZ - 1.1], [mx + RX + 1.1, rc - RZ - 1.1], [mx + RX + 1.1, zc - Z - 1], [X + 1.1, zc - Z - 1], [X + 1.1, zs + 1.2], [xw - 1.6, zs + 1.7], [xw - 1.6, zc - Z - 1], [mx - RX - 1.1, zc - Z - 1]],
  coll: [[xw - 1.5, xr + 0.4, zc - Z - 0.6, zs + 1.6, LOW], ...posts(stand, h.top, 0.17), slab([xw - G, xe], [zc - Z, zs + G], F), slab([xe, xr], [zs, zs + G], F), [xw, xe, zc - Z - 0.1, zc - Z + 0.1, h.top, null, F], [xe, -B / 2, zc - Z, zs, h.top], [B / 2, X, zc - Z, zs, h.top], [xr, X + 0.6, zc - Z, zs + 0.55, T],
    [mx - RX - 0.6, mx + RX + 0.6, rc - RZ - 0.7, yz0 + 0.55, T], [wl - W - 0.6, yx0 + 0.5, yz0 + 0.55, yz1, T], [yx1 - 0.5, wr + W + 0.6, yz0 + 0.55, yz1, T], [yx0 + 0.5, yx1 - 0.5, yz0 + 0.55, yz1 - 0.55, 0.02], [yx0 + 0.5, yx1 - 0.5, yz1 - 0.55, yz1, T],
    box_(wl, yz0, yz1, h.top), box_(wr, yz0, yz1, h.top), [mx - g.X, mx - g.X + rb[0], rc - RZ, rc + RZ, g.top], [mx + g.X - rb[4], mx + g.X, rc - RZ, rc + RZ, g.top], [mx - g.X + rb[0], mx + g.X - rb[4], rc - RZ, rc + RZ + 0.1, RF], [mx - g.X, mx + g.X, rc - RZ - 0.1, rc - RZ + 0.1, g.top], ...gate, ...inStep],
  notes: `House modelled from the ${KHS('Treasure 442, 12-0004420000000-37')}, its text and four official photographs: men's range and women's range round a square yard, gate joined to the men's range, rooms and an open raised floor with the name board to its left, rooms and kitchen to its right, women's hall and rooms behind, square columns but round ones at the raised floor, railing round room and floor. Four bays of the men's range, gable roofs and bars over the kitchen door follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0004730); the women's hall of three by two bays and the board wall at the west end follow Gyeongju City (gyeongju.go.kr, 3D record of the village). Plaster, shutters, board gables, stone base, steps and posts on a lower terrace are read from the photographs. Place, heading and the ranges follow the mapped outline of 22 by 14 m. Estimated: bay widths, heights, windows of the outer sides, rooms of the side ranges, steps, tree and strokes on the board. The painted shrine to the north east keeps its mapped block and is not modelled; the walls round the house are left out. The inner yard is levelled.`,
});
