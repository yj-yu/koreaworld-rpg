// Bangchojeong, Gimcheon: two storey pavilion of three bays by two, a heated room in the middle of the upper floor, a gallery all round.
// Documented: 3 by 2 bays, room in the middle with a floor on four sides, firebox under it, railings, stairs at the left side, rebuilt 1788,
// hip and gable roof, two tiered wing brackets on the columns.
// From the photograph: bare grey timber, thick crooked lower posts on field stones, curved post railing on an ochre edge beam, fieldstone
// chamber round the firebox, white papered doors with a coarse grid, name board of three characters, props at the corners, low stone base.
import { hall } from '../halls-south/parts-hall.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { prop } from '../houses/parts-yard.mjs';
import { addCurvedLogPillar } from '../../../lib/heritage-park-kit.mjs';
import { C, KHS, finish, lines, open, posts, quad, range, slab, stair } from './parts-site.mjs';
import { blocks, ceiling, frames, wings } from './parts-frame.mjs';
import { paperDoors } from './parts-doors.mjs';
import { gyeja } from './parts-railing.mjs';
import { nameBoard } from './parts-names.mjs';

const at = { lat: 36.029634, lon: 128.040019, ry: 0.6381 };
const { k, ground } = await open({ ...at, seed: 2047, wood: 'dark', tint: { timber: '#7b6a59', timberDark: '#4a4037', red: '#6a5a4b', redDark: '#50443a', green: '#5f5145', greenHi: '#8b7c69', ochre: '#8b7c69', board: '#66574a', soffit: '#8c806f' } });
const bx = [2.7, 2.8, 2.7], bz = [2.75, 2.75], X = 4.1, Z = 2.75, GAL = 0.95, WHITE = '#dcd6c8', rise = 2.9, split = 0.46, lift = 0.75;
const T = range(ground, [-6.2, 6.2], [-4.6, 4.6]).hi + 0.42, F = T + 1.95, x0 = X + GAL, z0 = Z + GAL;

terrace(k, -5.75, 5.75, -4.5, 4.15, T, { faces: 'sewn', bottom: T - 0.62, size: 0.85, row: 0.3, hex: '#9c9484', top: '#b9b1a2', deep: 3, cope: 0.14, copeHex: '#a7a08f' });

// ---- lower storey: posts as they grew, chamber of the firebox ---------------------------------------------------------
const cols = lines(bx).flatMap((x, i) => lines(bz).map((z, j) => [x, z, i, j]));
for (const [x, z, i, j] of cols) {
  if (j === 1 && i % 3) continue; // these two stand inside the chamber
  k.cyl(x, z, T - 0.05, T + 0.13, 0.46, 0.36, 7, '#a49b8a', { cap: true });
  const [wx, , wz] = k.w([x, 0, z]), b = () => (k.rng() - 0.5) * 0.12; addCurvedLogPillar(k.b, wx, wz, T + 0.1, F - 0.3, 0.27, 0.23, b(), b(), k.v('#746555', 0.1), 8);
}
const [cx, cz] = [1.4, 1.5], stone = { size: 0.42, row: 0.26, hex: '#a1978a', joint: '#8a7c69', deep: 0.3, amt: 0.24 };
for (const [f, half] of [[k.at(0, cz, 0, T), cx], [k.at(0, -cz, Math.PI, T), cx], [k.at(cx, 0, Math.PI / 2, T), cz], [k.at(-cx, 0, -Math.PI / 2, T), cz]]) stoneFace(f, -half, half, 0, F - T - 0.32, 0, stone);
quad(k.at(0, -cz, Math.PI), -0.32, 0.32, T + 0.05, T + 0.65, 0.07, '#171310'); k.at(0, -cz, Math.PI).box(-0.5, 0.5, T + 0.65, T + 0.82, 0, 0.12, '#8f8676', { skip: 'n' });
quad(k, -0.2, 0.2, F - 0.62, F - 0.42, 0.07 + cz, '#1c1713'); // smoke hole under the floor

// ---- floor with its gallery -------------------------------------------------------------------------------------------
deck(k, [-x0, x0], [-z0, z0], F, { hex: '#837261', t: 0.2, gap: 0.42 });
for (const x of lines(bx)) k.beam([x, F - 0.33, -z0 - 0.05], [x, F - 0.33, z0 + 0.05], 0.22, 0.26, C.timber, { ends: 'both' });
for (const z of lines(bz)) k.beam([-x0 - 0.05, F - 0.34, z], [x0 + 0.05, F - 0.34, z], 0.2, 0.24, C.timber, { ends: 'both' });
const edge = '#92703f', open_ = 1.15; // the ochre edge beam; the railing leaves a gap for the stairs at the left end
for (const [a, b] of [[[-x0, z0], [x0, z0]], [[x0, z0], [x0, -z0]], [[x0, -z0], [-x0, -z0]], [[-x0, -z0], [-x0, z0]]]) k.beam([a[0], F - 0.13, a[1]], [b[0], F - 0.13, b[1]], 0.12, 0.26, edge, { ends: 'both' });
gyeja(k, [[-x0, z0], [x0, z0], [x0, -z0], [-x0, -z0]], F, { c: '#6b5c4d', board: '#786755', gap: 0.66 });
gyeja(k, [[-x0, -z0], [-x0, 0.2]], F, { c: '#6b5c4d', board: '#786755', gap: 0.66 }); gyeja(k, [[-x0, 0.2 + open_], [-x0, z0]], F, { c: '#6b5c4d', board: '#786755', gap: 0.66 });

// ---- upper storey -----------------------------------------------------------------------------------------------------
const h = hall(k, { bx, bz, y: F - 0.05, H: 2.42, B: 0.5, r: 0.17, zone: '#6b5c4d', over: 2.35, rise, foot: 0.05, stone: null, roofing: { split, lift, rows: 4, rafters: 0.42, double: 'all', gable: '#7a6a58' } });
eaveTiles(k, { EX: h.EX, EZ: h.EZ, eave: h.eave, lift, split }, { sides: 'snew', hex: '#80827e' });
wings(h, h.top, { n: 2, L: 0.45, c: '#6a5b4c', tip: '#8f8170', block: '#78695a' });
blocks(h, h.top + 0.02, 0.44, { c: '#7c6d5b', w: 0.8 });
const top = ceiling(k, h, { rise, split, wood: '#574a3e', plaster: '#cfc6b2', pitch: 0.5 });
frames(k, h, [-1.4, 1.4], top, { wood: '#6a5c4e', carved: '#7a6b5a' });
for (const s of [1, -1]) k.beam([s * X, h.top - 0.05, 0], [s * 1.4, h.top + 0.42, 0], 0.24, 0.32, '#6a5c4e', { ends: 'both' }); // curved cross beams from the side columns

// Room in the middle bay, papered doors on all four sides, white strips over the lintel.
const rz = 1.5, hi = h.top - 0.1, door = { top: 1.86, kind: 'grid', foot: 0, paper: '#e6e1d2', wood: '#6b5c4d', over: WHITE };
for (const [f, half, lit] of [[k.at(0, rz), cx, true], [k.at(0, -rz, Math.PI), cx, false], [k.at(cx, 0, Math.PI / 2), rz, false], [k.at(-cx, 0, -Math.PI / 2), rz, false]]) {
  paperDoors(f, -half, half, F, hi, { ...door, n: 3, lit });
  for (const u of [-0.5, 0.05, 0.6]) f.box(u * half - 0.04, u * half + 0.04, F + 1.9, hi, 0, 0.05, C.timber, { skip: 'nbt' });
}
for (const sx of [1, -1]) for (const sz of [1, -1]) k.cyl(sx * cx, sz * rz, F, h.top + 0.1, 0.12, 0.12, 6, C.timber, { low: 0.8 });
quad(k, -cx, cx, h.top - 0.12, h.top - 0.1, rz, WHITE);

nameBoard(k, '芳草亭', { y: h.top - 0.28, z: Z + 0.42, size: 0.46, lean: 0.24, ground: '#28241f', ink: '#d9d2c0', rim: '#54473a' });
const up = stair(k, { x: -x0 - 0.05, z: 0.2 + open_ / 2, turn: -Math.PI / 2, w: 1, y1: F - 0.2, y0: ground(-6.8, 0.8), rise: 0.22, tread: 0.2, kind: 'timber', hex: '#77685a' });
const base = stair(k, { x: 0.4, z: 4.15, w: 1.5, y1: T - 0.2, y0: ground(0, 4.5), rise: 0.2, tread: 0.3, hex: '#a39a89' });
for (const sx of [1, -1]) for (const sz of [1, -1]) prop(k, [sx * 5.5, sz * 3.95], [sx * (h.EX - 0.45), h.eave + lift * 0.6 - 0.25, sz * (h.EZ - 0.45)], T, { r: 0.1, hex: '#6a5c4e' });

const low = cols.filter(([, , i, j]) => !(j === 1 && i % 3));
await finish(k, {
  id: 'gimcheon-bangchojeong', name: '김천 방초정', en: 'Bangchojeong Pavilion, Gimcheon', gu: '김천', enGu: 'Gimcheon', ...at,
  footprint: [[-6.7, -5.3], [6.7, -5.3], [6.7, 5.3], [-6.7, 5.3]],
  coll: [[-5.75, 5.75, -4.5, 4.15, T], ...posts(low, F - 0.3, 0.25), [-cx, cx, -cz, cz, h.top], slab([-x0, x0], [-z0, z0], F), ...up, ...base, ...posts(low, h.top, 0.17).map(c => [...c, null, F])],
  notes: `Pavilion modelled from the ${KHS('Treasure 2047, 12-0020470000000-37')}: rebuilt in 1788, two tiered wing brackets on the columns, beams that run in from the side columns. Three by two bays on two storeys, the heated room in the middle with a floor on four sides, the firebox below it and the stairs at the left follow the heritage wiki of the Academy of Korean Studies (dh.aks.ac.kr). Grey timber, thick lower posts on natural stones, fieldstone chamber, railing with its ochre edge beam, papered grid doors, name board, props and base are read from the one official photograph. Centre (moved 0.5 m away from the road), heading and the 13 by 10.5 m of the eaves follow the mapped outline. Estimated: which long side is the front (the side of the road and the pond), bay widths, floor height of 1.95 m, side and rear views, bracket details, and the strokes on the board. The pond in front of the pavilion and the verse boards inside are left out.`,
});
