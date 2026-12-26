// Guest hall of the head house of the Kwon family, Yecheon: 4 by 2 bays, one bay of heated rooms on the left, three bays of open floor.
// Documented: bays, hip and gable roof, hall open to the front, board doors of two leaves at its side and back, railing all round, square
// posts with plain bearing blocks, richly worked timbers under the ceiling, narrow outer floor on all sides, joined to the main house.
// From photographs: ochre plaster in brown posts, white papered doors at the left, props under the four corners, a high fieldstone terrace,
// a flower bed edged with stones and four small stelae below it, a lower range that leads to the house behind.
// Mapped: an L of 158 square metres whose long arm (13.8 by 8.3 m) is the hall with its eaves and whose short arm is that range.
import { C, KHS, finish, start } from './parts-site.mjs';
import { hall, signboard } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { purlins, rafterCeiling, truss, underside } from '../halls2-south/parts-truss.mjs';
import { range } from './parts-range.mjs';
import { deck, hollow, railing, stilts } from './parts-floor.mjs';
import { bush, prop, stele, stones } from './parts-yard.mjs';

const at = { lat: 36.692322, lon: 128.397628, ry: 1.513 };
const { k, ground } = start({ ...at, seed: 457, wood: 'dark', tint: { timber: '#725842', timberDark: '#4a392b', board: '#69513d', red: '#705846', soffit: '#a99470' } });
const OCHRE = '#d3a35c', LEAF = '#6b4c36', B = 2.62, X = 2 * B, Z = B, Y = 0.62, F = Y + 0.72, over = 1.58, rise = 2.5, lift = 0.5;

// ---- hall -----------------------------------------------------------------------------------------------------------
const papered = { parts: [{ w: 0.62, t: 'door', n: 1, kind: 'none', foot: 0, sill: 0.1, top: 0.8, paper: '#e9e6dd', fill: OCHRE }, { w: 1.15, t: 'door', n: 2, kind: 'grid', foot: 0, sill: 0.1, top: 0.8, paper: '#e2dccb', leaf: '#8b7458', fill: OCHRE, lit: true }, { w: 0.62, t: 'door', n: 1, kind: 'none', foot: 0, sill: 0.1, top: 0.8, paper: '#e9e6dd', fill: OCHRE }] };
const boards = { t: 'plank', n: 2, sill: 0.3, side: 0.42, top: 0.8, leaf: LEAF, fill: '#7d5d43', over: OCHRE };
const lattice = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.28, side: 0.5, top: 0.76, paper: '#8d7c62', leaf: LEAF, fill: OCHRE };
const plain = { t: 'wall', fill: OCHRE, rails: [0.3, 0.7], posts: 1 };
const h = hall(k, { bx: [B, B, B, B], bz: [B, B], y: F - 0.06, H: 2.62, B: 0.36, r: 0.19, zone: OCHRE, over, foot: 0.07, stone: null, square: true, roofing: null, ext: 0.3, fill: { s: [papered, null, null, null], e: [boards, boards], n: [boards, boards, boards, plain], w: [plain, lattice] } });
const main = range(k, { a: -X - over, b: X + over, Z, over, plate: h.plate, eave: h.eave, rise, lift, split: 0.44, rows: 3, rafters: 0.52, gable: '#8b6f4d' });
eaveTiles(k, { EX: X + over, EZ: main.EZ, eave: main.eave, lift, split: 0.44 }, { sides: 'se' });
for (const F1 of Object.values(h.S)) F1.P.forEach((x, i) => { // bearing block on every post, small blocks along the tie beam
  F1.f.box(x - 0.24, x + 0.24, h.top + 0.02, h.top + 0.24, F1.d - 0.05, F1.d + 0.2, C.timber, { skip: 'nt', low: 0.6 });
  if (i) for (const t of [0.2, 0.4, 0.6, 0.8]) { const u = F1.P[i - 1] + (x - F1.P[i - 1]) * t; F1.f.box(u - 0.09, u + 0.09, h.top + 0.1, h.top + 0.25, F1.d - 0.03, F1.d + 0.1, C.timber, { skip: 'nt' }); }
});
// Inside of the open floor: rafters in ochre plaster, two frames with carved boards, purlins, the wall of the rooms.
{
  const top = underside(main, 0.32), xi = -X + B;
  rafterCeiling(k, { x0: xi, x1: X - 0.9, Z, top, plaster: '#cfae78', wood: '#6e523b', pitch: 0.66 });
  purlins(k, { x0: xi, x1: X - 0.5, Z, top, wood: '#73563d', size: 0.24 });
  for (const x of [xi + B, xi + 2 * B]) truss(k, x, { Z, H: h.top, top, wood: '#6f523a', carved: '#8c6a48', beam: [0.3, 0.36] });
  const f = k.at(xi, 0, Math.PI / 2);
  for (const s of [1, -1]) panel(f, s > 0 ? 0.1 : -Z + 0.1, s > 0 ? Z - 0.1 : -0.1, F, h.plate, { t: 'door', n: 2, kind: 'straight', foot: 0.24, side: 0.42, sill: 0.08, top: 0.68, paper: '#d6c8a5', leaf: LEAF, fill: OCHRE });
  signboard(k.at(0, -Z + 0.1), xi + 1.5 * B, h.top - 0.55, 0.05, { w: 1.7, h: 0.6, n: 3, tilt: 0.1, ground: '#d8d0bb', ink: '#2c2822' });
}

// ---- floor, narrow outer floor with railing, props ------------------------------------------------------------------
const G = 0.62, nx = X + G, nz = Z + G;
deck(k, [-X, X], [-Z, Z], F, { hex: '#8d6e4f' });
for (const s of [1, -1]) { deck(k, [-nx, nx], s > 0 ? [Z, nz] : [-nz, -Z], F, { hex: '#81644a', edges: s > 0 ? 'sew' : 'new' }); deck(k, s > 0 ? [X, nx] : [-nx, -X], [-Z, Z], F, { along: 'x', hex: '#81644a', edges: s > 0 ? 'e' : 'w' }); }
railing(k, [[-nx + 0.06, -nz + 0.06], [-nx + 0.06, nz - 0.06], [nx - 0.06, nz - 0.06], [nx - 0.06, -nz + 0.06], [-nx + 0.06, -nz + 0.06]], F, { h: 0.5, gap: 0.95, c: '#77604a', board: '#6a5440' });
const on = () => Y, line = [-X, -B, 0, B, X];
stilts(k, line.flatMap(x => [[x, Z], [x, -Z]]).concat([[-X, 0], [X, 0]]), F - 0.06, on, { r: 0.16, square: true });
stilts(k, line.flatMap(x => [[x, nz - 0.12], [x, -nz + 0.12]]).concat([[-nx + 0.12, 0], [nx - 0.12, 0]]), F - 0.16, on, { r: 0.08, square: true, high: 0.08 });
for (const [f, a] of [[k.at(0, Z), X], [k.at(0, -Z, Math.PI), X], [k.at(X, 0, Math.PI / 2), Z], [k.at(-X, 0, -Math.PI / 2), Z]]) hollow(f, -a, a, Y, F, -0.3);
for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1]]) prop(k, [sx * (X + 1.12), sz * (Z + 1.12)], [sx * (X + 1.2), h.eave + lift - 0.42, sz * (Z + 1.2)], Y);

// ---- range that leads to the house behind ---------------------------------------------------------------------------
// Local x of this frame runs up the hill (-z), local z to the right of the hall front turned round, which is the outer side.
const YA = 2.35, L = 7.6, ax = -3.5, WZ = 1.6, q = k.at(ax, -Z - 0.75 - L / 2, Math.PI / 2);
const win = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.34, side: 0.5, top: 0.74, paper: '#ded1b0', leaf: LEAF, fill: OCHRE };
const store = { t: 'plank', n: 2, sill: 0.1, side: 0.55, top: 0.78, leaf: LEAF, fill: OCHRE };
const g = hall(q, { bx: [L / 3, L / 3, L / 3], bz: [2 * WZ], y: YA, H: 1.95, B: 0.14, r: 0.13, zone: OCHRE, over: 1, foot: 0.1, square: true, roofing: null, ext: 0.1, fill: { s: [store, win, plain], n: [win, { ...win, lit: true }, plain], e: [plain], w: [plain] } });
range(q, { a: -L / 2 - 0.9, b: L / 2 + 0.85, ends: ['joint', 'hip'], Z: WZ, over: 1, end: 0.85, plate: g.plate, rise: 1.5, lift: 0.28, split: 0.4, rows: 3, rafters: 0.5, gable: OCHRE, clip: (x, y) => x > -L / 2 + 0.3 || y > main.at(Z + 0.75 + L / 2 + x) - 0.05 });

// ---- terrace, steps, bed with stones and stelae ---------------------------------------------------------------------
const front = Z + 1.75, low = Math.min(ground(-6, front), ground(6, front));
terrace(k, -X - 1.75, X + 1.75, -Z - 1.6, front, Y, { bottom: s => (s === 's' ? low - 0.1 : -0.3), faces: 'sew', size: 0.72, row: 0.34, hex: '#ab8f64', joint: '#a5824f', amt: 0.24, top: '#b39a6f' });
terrace(k, ax - WZ - 0.6, ax + WZ + 0.6, -Z - 0.8 - L, -Z - 0.7, YA, { bottom: Y, faces: 'esw', size: 0.6, row: 0.3, hex: '#a08a67', top: '#b39a6f' });
steps(k.at(ax + WZ + 0.62, -Z - 1.12, Math.PI / 2), 0.9, YA, Y, { cheek: '', tread: 0.3 });
{
  const y = (x, z) => ground(x, z) + 0.02, z = front + 3;
  stones(k, [[-6.4, front + 1.2, y(-6.4, front + 1.2)], [-5.2, z, y(-5.2, z)], [0, z + 0.3, y(0, z + 0.3)], [4.6, z, y(4.6, z)]], { size: 0.62, h: 0.32 });
  for (let i = 0; i < 4; i++) stele(k, -2 + i * 1.25, z - 0.75, y(-2 + i * 1.25, z - 0.75), { h: 0.95 + (i % 2) * 0.12 });
  [[-5.1, 1.7, 0.55], [-4, 0.9, 0.7], [-2.7, 1.1, 0.5], [0.1, 0.9, 0.62], [2.4, 1, 0.55], [3.9, 1.5, 0.68]].forEach(([x, d, r], i) => bush(k, x, front + d, y(x, front + d), r, { seed: i + 3, sub: 1, ...(i % 3 === 1 && { midHex: '#6d6a3c', sunHex: '#98864e' }) }));
}

await finish(k, {
  id: 'yecheon-chogan-byeoldang', name: '예천권씨 초간종택 별당', en: 'Guest Hall of the Chogan Head House, Yecheon', gu: '예천', enGu: 'Yecheon', ...at,
  footprint: [[-6.45, -11.3], [-1, -11.3], [-1, -4.5], [7.2, -4.5], [7.2, 4.6], [5, 7.8], [-6, 7.8], [-7.1, 4.6], [-7.1, -4.6], [-6.45, -5.4]],
  coll: [[-X - 1.7, X + 1.7, -Z - 1.6, front, F + 2.6], [ax - WZ - 0.6, ax + WZ + 0.6, -Z - 0.8 - L, -Z - 1.6, YA + 2.1]],
  notes: `Hall modelled from the ${KHS('Treasure 457, 12-0004570000000-37')}: 4 by 2 bays, three floored bays open to the front, one bay of heated rooms on the left divided in two, two leaves of boards at the side and back, railing all round, finely worked timbers inside. The narrow outer floor on four sides follows the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0038035), the square posts with plain bearing blocks the heritage wiki of the Academy of Korean Studies (dh.aks.ac.kr). Ochre plaster, papered doors, corner props, terrace, stelae and flower bed are read from the official photographs. Position, heading and size follow the mapped L shaped outline. Estimated: bay widths, heights, the rear wall, the range towards the main house beyond its outline, the carving of the inner frames and the strokes on the signboard.`,
});
