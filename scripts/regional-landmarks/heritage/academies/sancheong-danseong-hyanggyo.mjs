// Myeongnyundang, lecture hall of the county school of Danseong, raised in 1725: an open floor of three bays between two rooms whose roofs run across
// it, so that the roof has the shape of the letter 工. It stands on the edge of the slope: the way into the school climbs under the middle bay.
// Mapped: an outline of 15 by 8.5 m (eaves). Front +z is the outside, down the slope; the school yard lies behind at the level of the floor.
import { column } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';
import { rafterCeiling, underside } from '../halls2-south/parts-truss.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { range, slopeAt } from '../houses/parts-range.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { C, block, floor, keep, publish, quad, slab, stair, start } from './parts-site.mjs';
import { boardBay } from './parts-doors.mjs';
import { board } from './parts-names.mjs';

const at = { lat: 35.30898, lon: 127.955135, ry: 0.2332 };
const WOOD = '#6b5340', GREY = '#85786a', CLAY = '#cdb794', STONE = '#b09f7e';
const { k } = start({ ...at, seed: 2093, wood: 'dark', tint: { timber: WOOD, board: '#6f6357', soffit: '#a4977f', plaster: CLAY, stoneHi: '#b3aa99' } });
const Y = 2.6, F = Y + 0.5, H = 2.75, top = F + H, plate = top + 0.16, xs = [-6.2, -3.6, -1.2, 1.2, 3.6, 6.2], Z = 2.7, W = 3.25, half = 1.3, mid = 4.9, r = 0.17;

// ---- roofs: a long one over the hall between two that run from front to back, each with a boarded gable over a short hip ------------------------
const eave = plate + 0.28, long = { eave, rise: 2.2, EZ: Z + 1.25 }, cross = { eave: eave - 0.02, rise: 2.15, EZ: half + 1.25 }, long_ = slopeAt(long), cross_ = slopeAt(cross), look = { rows: 3, lod: 1, rafters: 0.5, course: 0.42, gable: '#6f6357' };
range(k, { a: -mid, b: mid, ends: ['joint', 'joint'], Z, over: 1.25, plate, eave, rise: long.rise, ...look, clip: (x, y) => Math.abs(x) < mid - half - 1 || y > cross_(Math.abs(x) - mid) - 0.3 });
for (const s of [1, -1]) {
  const f = k.at(s * mid, 0, Math.PI / 2), L = W + 1.2, inner = (x, y, z) => z * s > -0.2 || y > long_(x) - 0.3; // the slope over the hall dies into the long roof
  range(f, { a: -L, b: L, ends: ['hip', 'hip'], Z: half, over: 1.25, end: 1.2, plate, eave: cross.eave, rise: cross.rise, split: 0.36, lift: 0.34, ...look, clip: inner });
  for (const e of [1, -1]) keep(f, (x, y, z) => x * e > 0 && inner(x, y, z), () => eaveTiles(f, { EX: L, EZ: cross.EZ, eave: cross.eave, lift: 0.34, split: 0.36 }, { sides: e > 0 ? 'sen' : 'swn', hex: '#9a9b96' }));
}
keep(k, x => Math.abs(x) < mid - half - 1.1, () => eaveTiles(k, { EX: mid, EZ: long.EZ, eave, lift: 0 }, { sides: 'sn', hex: '#9a9b96' }));
const under = underside(long, 0.32); rafterCeiling(k, { x0: -3.6, x1: 3.6, Z, top: under, plaster: '#e0dac9', wood: WOOD, pitch: 0.55 });
for (const x of [-1.2, 1.2]) { // bent main beams, collar beams on short posts
  const P = [[-Z, top], [-1.2, top + 0.22], [1, top + 0.26], [Z, top + 0.02]]; P.slice(1).forEach(([z, y], i) => k.beam([x, P[i][1], P[i][0]], [x, y, z], 0.34, 0.42, '#77604a', { ends: '' }));
  k.beam([x, top + 1.05, -1.5], [x, top + 1.05, 1.5], 0.22, 0.26, '#77604a', { ends: 'both' }); for (const z of [-1.2, 1.2]) k.box(x - 0.11, x + 0.11, top + 0.4, top + 0.95, z - 0.11, z + 0.11, WOOD, { skip: 'tb' });
}
for (const z of [-1.35, 0, 1.35]) k.beam([-3.6, under(z) - 0.16, z], [3.6, under(z) - 0.16, z], 0.2, 0.2, WOOD, { ends: '' });

// ---- posts and beams -------------------------------------------------------------------------------------------------------------------------------
for (const x of xs) for (const z of Math.abs(x) > 2 ? [-W, W] : [-Z, Z]) {
  const low = Math.abs(x) < 2, y = low ? (z > 0 ? 0.72 : F - 0.3) : Y + 0.02;
  column(k, x, z, y, top - y, { r: low ? 0.2 : r, c: WOOD, foot: 0.2, stone: '#b3a68d' });
}
for (const s of [1, -1]) {
  const f = k.at(0, 0, s > 0 ? 0 : Math.PI);
  f.beam([-3.6, top - 0.14, Z], [3.6, top - 0.14, Z], 0.17, 0.28, WOOD, { ends: '' }); f.beam([-3.6, plate + 0.08, Z], [3.6, plate + 0.08, Z], 0.2, 0.2, WOOD, { ends: '' });
  for (const e of [1, -1]) { f.beam([e * mid - half - 0.25, top - 0.14, W], [e * mid + half + 0.25, top - 0.14, W], 0.17, 0.28, WOOD, { ends: 'both' }); f.beam([e * mid - half - 0.35, plate + 0.08, W], [e * mid + half + 0.35, plate + 0.08, W], 0.2, 0.2, WOOD, { ends: 'both' }); }
  const g = k.at(s * 6.2, 0, s * Math.PI / 2); g.beam([-W, top - 0.14, 0], [W, top - 0.14, 0], 0.17, 0.28, WOOD, { ends: 'both' }); g.beam([-W, plate + 0.08, 0], [W, plate + 0.08, 0], 0.2, 0.2, WOOD, { ends: 'both' });
}

// ---- outside: board windows over the passage, clay walls of the two rooms ---------------------------------------------------------------------------
const out = k.at(0, Z), clay = { t: 'wall', fill: CLAY, wood: WOOD, rails: [0.3, 0.72] };
xs.slice(1, 4).forEach((x, i) => { const w = 2.4; for (const f of [out, k.at(0, Z - 0.05, Math.PI)]) boardBay(f, f === out ? x + r : -x - w + r, f === out ? x + w - r : -x - r, F, top - 0.28, { fill: '#9b8a74', over: '#9b8a74', wood: WOOD, leaf: '#786a5b', w: 1.72, sill: 0.42, head: 2.05, cols: 2, rows: 1, rail: [0.12, 2.16] });
  if (i === 1) { quad(out, x + 0.62, x + 1.78, F + 0.5, F + 1.97, 0.05, '#231d18'); for (const s of [1, -1]) k.at(s * 0.62, Z + 0.06, -s * 0.95).box(s > 0 ? 0 : -0.6, s > 0 ? 0.6 : 0, F + 0.46, F + 2, -0.02, 0.03, '#a78a63', { skip: '' }); } });
for (const s of [1, -1]) {
  const a = s * mid - half + r, b = s * mid + half - r, side = k.at(s * 6.2, 0, s * Math.PI / 2);
  panel(k.at(0, W), a, b, Y + 0.1, top - 0.28, clay);
  const S = (z0, z1, spec) => panel(side, (s > 0 ? -z1 : z0) + r, (s > 0 ? -z0 : z1) - r, Y + 0.1, top - 0.28, spec);
  S(0.9, W, clay); S(-1.55, 0.9, { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.36, top: 0.76, side: 0.6, leaf: GREY, wood: WOOD, fill: CLAY, paper: '#d8cba9' });
  for (const z of [0.9, -1.55]) side.box(-s * z - 0.18, -s * z + 0.18, Y, top, -0.05, 0.1, WOOD, { skip: 'nbt' });
  const hall = k.at(s * 3.6, 0, -s * Math.PI / 2), lat = { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.1, top: 0.74, side: 0.12, leaf: '#7a6048', wood: WOOD, fill: '#d9cfb8', paper: '#dccda6' };
  for (const [z0, z1] of [[-1.55, 0.55], [0.55, Z]]) panel(hall, (s > 0 ? z0 : -z1) + 0.1, (s > 0 ? z1 : -z0) - 0.1, F, top - 0.1, lat);
  const yardside = k.at(0, -1.55, Math.PI); panel(yardside, -s * mid - half + r, -s * mid + half - r, F, top - 0.2, { ...lat, side: 0.45, kind: 'straight' }); // room door behind an open porch
  deck(k, [s * mid - half, s * mid + half], [-W + 0.05, -1.55], F, { hex: '#8f7c66', along: 'z', gap: 0.4, edges: 'new', under: false });
}
deck(k, [-3.6, 3.6], [-Z, Z], F, { hex: '#8a6f55', along: 'z', gap: 0.45, edges: 'ns', t: 0.24 });
for (const x of [-1.2, 1.2]) k.beam([x, F - 0.36, -Z - 0.2], [x, F - 0.36, Z + 0.3], 0.24, 0.28, WOOD, { ends: 'both' });
for (const s of [1, -1]) k.beam([-3.6, F - 0.22, s * Z], [3.6, F - 0.22, s * Z], 0.18, 0.26, WOOD, { ends: '' });
board(k, '明倫堂', { y: top - 0.32, z: Z - 0.55, size: 0.5, lean: 0, rim: '#3b302a' }); board(k.at(0, 0, Math.PI), '明倫堂', { y: top - 0.42, z: -Z + 0.12, size: 0.46, lean: 0.1, rim: '#3b302a' });

// ---- two blocks of rubble with the climbing way between them, yard behind ------------------------------------------------------------------------
const gap = 2.05, X = 7.5, zf = W + 0.65, back = -6.4, rough = { size: 0.62, row: 0.36, hex: STONE, amt: 0.3 };
for (const s of [1, -1]) {
  const c = s * (gap + X) / 2, e = (X - gap) / 2;
  stoneFace(k.at(c, zf), -e, e, 0, Y, 0, rough); stoneFace(k.at(s * X, (zf + back) / 2, s * Math.PI / 2), -(zf - back) / 2, (zf - back) / 2, 0, Y, 0, { ...rough, size: 0.95, row: 0.5 });
  stoneFace(k.at(s * gap, (zf + back) / 2, -s * Math.PI / 2), -(zf - back) / 2, (zf - back) / 2, 0, Y, 0, { ...rough, size: 0.95, row: 0.5, deep: 0 });
  floor(k, Math.min(s * gap, s * X), Math.max(s * gap, s * X), back, zf, Y, '#aea48f');
}
const foot = stair(k, { x: 0, z: zf - 0.1, w: 2 * gap, y1: 0.7, y0: 0, rise: 0.23, tread: 0.36, hex: '#a3957a' }), zs = -2.1, climb = 9, tread = 0.3;
floor(k, -gap, gap, zs, zf - 0.1, 0.7, '#a39a84');
const inner = stair(k.at(0, 0, 0), { x: 0, z: zs - climb * tread, w: 2 * gap, y1: Y, y0: 0.7, rise: (Y - 0.7) / climb, tread, hex: '#a3957a' });
floor(k, -gap, gap, back, zs - climb * tread, Y, '#aea48f'); quad(k.at(0, back, Math.PI), -X, X, -4, Y, 0, C.stoneDark);

await publish(k, {
  id: 'sancheong-danseong-hyanggyo', name: '산청 단성향교 명륜당', en: 'Myeongnyundang, Danseong County School, Sancheong', gu: '산청', enGu: 'Sancheong', ...at, code: '12-0020930000000-38', yard: { level: 79, outline: [[-7, -1], [7, -1], [7, 6], [-7, 6]], edge: 1, reach: 9 }, // only the foot of the front, so that the slope still meets the yard behind
  footprint: [[-X - 0.2, -4.6], [-4.4, back], [X + 0.2, back], [X + 0.2, zf + 0.6], [2.4, zf + 0.6], [2.4, zf + 1.7], [-2.4, zf + 1.7], [-2.4, zf + 0.6], [-X - 0.2, zf + 0.6]],
  coll: [...[1, -1].flatMap(s => [[Math.min(s * gap, s * X), Math.max(s * gap, s * X), back, zf, Y], block(s * mid, 0.85, half, W - 0.85, top), block(s * mid, -(W + 1.55) / 2, half, (W - 1.55) / 2, F), block(s * 1.2, Z, 0.2, 0.2, F - 0.5)]),
    [-gap, gap, zs, zf - 0.1, 0.7], [-gap, gap, back, zs - climb * tread, Y], ...foot, ...inner, slab([-3.6, 3.6], [-Z, Z], F, 0.3), [-3.6, 3.6, Z - 0.1, Z + 0.1, top, null, F - 0.3]],
  notes: {
    documented: 'the lecture hall of 1725 in the manner of a raised pavilion, with a roof in the shape of the letter 工.',
    seen: 'three middle bays with board windows over an open passage, rooms at both ends under roofs that run across with grey boarded gables to the outside and to the yard, clay walls, two blocks of rubble with steps between them, the floor nearly level with the yard behind, open porches on the yard side of the rooms, bent beams and plaster between the rafters, the name board.',
    estimated: 'bay widths and depth (fitted to the mapped outline of 15 by 8.5 m of the eaves), all heights, how the two roofs meet, the step of the passage, windows in the side walls, the strokes on the board.',
    left: 'the shrine, study halls and outer range of the school, which are mapped round it.',
  },
});
