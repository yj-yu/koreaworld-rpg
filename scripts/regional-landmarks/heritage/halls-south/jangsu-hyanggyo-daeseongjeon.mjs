// Daeseongjeon, the shrine hall of the Confucian school of Jangsu: 3 by 3 bays under a wide gable roof.
// Documented: gable roof, open front aisle, two leaved door in the middle, one leaf and a lattice window in each side bay, bracket sets
// on the front columns only (two outer steps, three wings), and the bent struts beside the corner columns that hold up the long verges.
// From photographs: red timber with yellow boards, round emblems on the doors, a low dressed base, three paved strips, an earth wall with tiles.
// Mapped: eave outline 15 by 12.5 m, front to the south south west.
import { roof, wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, floor, quad, start } from './parts-site.mjs';
import { bracketSet, loft, tongue } from './parts-brackets.mjs';
import { fillSide, hall, ridgeBed, signboard } from './parts-hall.mjs';
import { path, steps, terrace } from './parts-yard.mjs';

const at = { lat: 35.648481, lon: 127.523265, ry: -0.3927 };
const { k, ground } = start({ ...at, seed: 272, wood: 'painted', tint: { green: '#3f6f5e', greenHi: '#79a08c' } });
const RED = '#7b2f26', YELLOW = '#d3a03c', DARK = '#5a241d', Y = 0.95, H = 3.0, B = 0.8, r = 0.21;
const bx = [2.95, 3.4, 2.95], bz = [2.5, 2.5, 1.7];

const boards = { t: 'wall', fill: YELLOW, wood: RED, rails: [0.34, 0.67], posts: 2 };
const h = hall(k, {
  bx, bz, y: Y, H, B, r, col: RED, beam: '#6f3a2c', zone: '#cbb98f', over: 1.95, end: 2.35, ext: 2.0, rise: 3.1, foot: 0.12, inner: [[1, 2], [2, 2]], roofing: null,
  fill: { e: [{ t: 'open' }, boards, boards], w: [boards, boards, { t: 'open' }], n: [boards, boards, boards] },
});
const lift = 0.45, R = roof(k, { EX: h.EX, EZ: h.EZ, eave: h.eave, rise: 3.1, kind: 'matbae', plate: h.plate, wallX: h.X, wallZ: h.Z, lift, rows: 4, double: 'all', rafters: 0.6, pitch: 0.44, gable: '#7a3d30', rafterCol: '#9a5a44', tip: C.greenHi });
ridgeBed(k, R.GX, h.eave + 3.1, lift);

// ---- front behind the aisle -----------------------------------------------------------------------------------------
const leaf = { t: 'door', kind: 'straight', foot: 0.36, roundel: ['#d8d5bd', '#5d9180'], leaf: RED, wood: RED, board: '#6f9a88', paper: '#cfc8b4', top: 0.78, over: YELLOW };
const flank = { t: 'wall', fill: '#8f4a38', wood: RED, rails: [0.3, 0.55, 0.78] };
const window = { t: 'window', n: 1, kind: 'grid', foot: 0, sill: 0.48, top: 0.78, wood: RED, leaf: DARK, paper: '#b7b7a6', below: '#8f4a38', over: YELLOW };
fillSide(h.S.s, [{ parts: [{ w: 1.5, ...window }, { w: 1, ...leaf, n: 1 }] }, { parts: [{ w: 0.7, ...flank }, { w: 2, ...leaf, n: 2 }, { w: 0.7, ...flank }] }, { parts: [{ w: 1, ...leaf, n: 1 }, { w: 1.5, ...window }] }], Y + 0.02, h.top - 0.1, r, bz[2]);
k.beam([-h.X, h.top - 0.12, h.Z - bz[2]], [h.X, h.top - 0.12, h.Z - bz[2]], 0.2, 0.3, RED, { ends: '' });
quad(k, -h.X, h.X, h.top, h.plate + 0.25, h.Z - bz[2], k.v(YELLOW).map(v => v * 0.55));
floor(k, -h.X, h.X, h.Z - bz[2], h.Z, h.plate + 0.24, '#5d4a38');
for (const x of h.S.s.P) k.beam([x, h.top - 0.2, h.Z - bz[2]], [x, h.top - 0.2, h.Z], 0.18, 0.28, RED, { ends: '' });

// ---- brackets on the front columns only, plain wings behind ---------------------------------------------------------
const paint = { tongue: ['#a8573a', '#5d8f7b', '#b06a42'], arm: ['#5d8f7b', '#a8573a'], block: '#c9b98f' };
for (const x of h.S.s.P) {
  bracketSet(k, x, h.Z, h.top + 0.02, B, { tiers: 3, colors: paint, step: 0.27, up: 0.2, wide: 0.5, bud: true, seat: '#5d8f7b', n: 3 });
  for (const s of [1, -1]) tongue(k.at(x, h.Z - 0.05, s * Math.PI / 2), 0, h.top - 0.42, 0.18, 0.75, 0.14, { w: 0.1, h: 0.26, c: '#5d8f7b' });
}
for (const x of h.S.n.P) bracketSet(h.S.n.f, x, h.Z, h.top, B, { tiers: 1, colors: paint, step: 0.3, up: 0.1, blocks: false });
// Painted rests between the columns under the plate.
h.S.s.P.slice(1).forEach((x, i) => { for (const u of [0.33, 0.67]) loft(k, x - bx[i] * u, [[h.Z - 0.02, h.top + 0.3, 0.55, 0.4], [h.Z + 0.12, h.top + 0.34, 0.4, 0.3]], u < 0.5 ? '#6f9a88' : '#a8573a'); });

// ---- bent struts beside the corner columns: a grown curve from the column foot out to the verge purlin --------------
for (const sx of [1, -1]) for (const z of [h.Z, -h.Z]) {
  const f = k.at(sx * h.X, z, sx * Math.PI / 2), pts = [[0.1, 1.0], [0.34, 1.6], [0.5, 2.15], [0.85, 2.7], [1.5, 3.12]];
  for (let i = 0; i + 1 < pts.length; i++) { const [a, c] = [pts[i], pts[i + 1]]; f.beam([0, Y + a[1], a[0]], [0, Y + c[1], c[0]], 0.17, 0.26, RED, { ends: i ? '' : 'both' }); }
}
signboard(k, 0, h.top + 0.12, h.Z + 0.85, { w: 2, h: 0.72, n: 3, tilt: 0.26, frame: '#7a3a2c' });

// ---- base, paved strips and wall ------------------------------------------------------------------------------------
const gy = (x, z) => ground(x, z) + 0.08, X = h.X + 1.3, Z0 = -h.Z - 1.1, Z1 = h.Z + 1.5;
terrace(k, -X, X, Z0, Z1, Y, { bottom: s => (s === 's' ? -0.75 : -0.6), faces: 'sew', cope: 0.22, size: 1.5, row: 0.42, dressed: true, amt: 0.1, top: '#c2b8a4' });
for (const x of [-3.4, 3.4]) steps(k.at(x, Z1), 1.2, Y, ground(x, Z1 + 1), { cheek: '' });
steps(k.at(0, Z1), 1.9, Y, ground(0, Z1 + 1), { cheek: '' });
path(k, 0, 1.7, Z1 + 3.0, Z1 + 11, gy, { step: 0.8, cols: 2, hex: '#cfcabd' });
for (const x of [-3.6, 3.6]) path(k, x, 0.75, Z1 + 3.0, Z1 + 11, gy, { step: 1.6, hex: '#b9bab8' });
const w = (x, z) => [x, z, ground(x, z)];
tiledWall(k, [w(-10.4, 13), w(-10.4, 6), w(-10.4, -1), w(-10.4, -8), w(-3.5, -8), w(3.5, -8), w(10.4, -8), w(10.4, -1), w(10.4, 6), w(10.4, 13)], { h: 1.9, seg: 3.5, body: '#a08a63' });

await finish(k, {
  id: 'jangsu-hyanggyo-daeseongjeon', name: '장수향교 대성전', en: 'Daeseongjeon Hall of Jangsuhyanggyo Confucian School', gu: '장수', enGu: 'Jangsu', ...at,
  footprint: [[-10.9, -8.5], [10.9, -8.5], [10.9, 17], [-10.9, 17]], coll: [[-X, X, Z0, Z1, Y + H], [-10.7, -10.1, -8.3, 13, 2], [10.1, 10.7, -8.3, 13, 2], [-10.7, 10.7, -8.3, -7.7, 2.5]],
  notes: `Hall modelled from the ${KHS('Treasure 272, 1123502720000')}: 3 by 3 bays, gable roof, two leaved door in the middle, one leaf and a lattice window in each side bay. The open front aisle, the bracket sets of two steps and three wings on the front columns only, and the bent struts at the corner columns follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0048611) and press descriptions. Colours, round door emblems, paved strips and the tiled wall are read from the official photographs. Position, heading and eave size follow the mapped outline (15 by 12.5 m). Estimated: bay widths, heights, side and back walls, course of the yard wall, strokes on the signboard.`,
});
