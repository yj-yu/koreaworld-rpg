// Guesthouse of Nagan in Suncheon: main hall of 3 bays under a gable roof, lower wings of 2 bays on both sides with hip and gable ends, 3 bays deep.
// Nothing is mapped at the official point. Heading follows the houses and lanes of the walled town around it.
import { headRow } from './parts-heads.mjs';
import { apron } from './parts-base.mjs';
import { openRoof, rangeHall } from './parts-frame.mjs';
import { floor, publish, quad, start } from './parts-site.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';

const at = { lat: 34.907412, lon: 127.341391, ry: -0.55 };
const WOOD = '#8a5540', DARK = '#5f3d30', WHITE = '#e6e1d4', TEAL = '#4a6e62';
const { k, ground } = start({ ...at, seed: 170, wood: 'painted', tint: { timber: WOOD, red: '#8f6350', greenHi: '#7d9a86', green: '#5c7466', soffit: '#a59a84', stone: '#a9987c', stoneHi: '#bfb096', board: DARK } });
const Y = 0.95, F = Y + 0.52, BM = 3.35, BW = 3.05, XM = 1.5 * BM, bz = [2.5, 3, 2.5], Z = 4, overS = 1.55;
const pal = { seat: '#74503d', wing: '#7f8f78', wing2: '#8a6a50', arm: '#85604a', block: '#9b7a58', beam: '#7a5442' };
const frame = { y: Y, r: 0.22, col: WOOD, beam: '#7a4f3e', plateCol: '#6d4a3a', foot: 0.14, colN: 9 };
const infill = { t: 'wall', fill: WHITE, wood: DARK, rails: [0.5], posts: 2 };

// ---- main hall: open porch of one bay, four lattice leaves in every bay behind it, lotus buds on the front heads --------
const M = rangeHall(k, { ...frame, bx: [BM, BM, BM], bz, H: 3.4, B: 0.6, zone: '#93806a', fill: { n: [infill, infill, infill], e: [null, infill, infill], w: [infill, infill, null] } },
  { ends: ['gable', 'gable'], out: [0.72, 0.72], over: overS + 0.1, rise: 3.05, lift: 0.4, double: true, gable: WHITE, tiles: 's' });
headRow(k, M, { pal, sides: 's', between: 1, board: { hex: '#6f8f80', heart: '#a8604c' }, corners: [], bud: '#c98274', reach: 0.55 });
headRow(k, M, { pal, sides: 'n', wings: 1, fine: false, reach: 0.35, corners: [] });
const porch = k.at(0, Z - bz[2]);
for (let i = 0; i < 3; i++) {
  const x = (i - 1) * BM;
  panel(porch, x - BM / 2 + 0.17, x + BM / 2 - 0.17, F, M.top, { t: 'door', n: 4, kind: 'grid', foot: 0.3, sill: 0.08, top: 0.72, leaf: '#4f3b30', wood: DARK, paper: '#c9bfa6', board: TEAL, over: '#5d8172', lit: i === 1 });
}
for (const s of [-1, 1]) for (const i of [0, 1]) porch.cyl(s * BM * (i + 0.5), 0, Y, M.plate, 0.2, 0.19, 8, WOOD);
for (const x of [-1.5, -0.5, 0.5, 1.5]) k.beam([x * BM, M.top + 0.2, Z - bz[2]], [x * BM, M.top + 0.2, Z], 0.24, 0.34, '#77906f', { ends: '' });
quad(k.at(0, 0, 0), -XM, XM, M.top, M.plate + 0.3, Z - bz[2], '#5d6f60');

// ---- wings: a room with one window beside the main hall, then a bay open on three sides ---------------------------------
const xw = XM + BW, rear = [{ ...infill, posts: 1 }];
for (const s of [1, -1]) {
  const f = k.at(s * xw, 0), outer = s > 0 ? 'e' : 'w', room = s > 0 ? 0 : 1; // number of the room bay seen from the front
  const w = rangeHall(f, { ...frame, bx: [BW, BW], bz, H: 2.85, B: 0.42, r: 0.2, zone: WHITE, skipCol: i => i === (s > 0 ? 0 : 2), fill: { n: s > 0 ? [null, ...rear] : [...rear, null] } },
    { ends: s > 0 ? ['joint', 'hip'] : ['hip', 'joint'], out: s > 0 ? [0.3, overS] : [overS, 0.3], over: overS, rise: 2.75, lift: 0.42, rows: 2, rafters: 0.72, gable: WHITE, tiles: 's' + outer });
  headRow(f, w, { pal, sides: 's' + outer, wings: 1, fine: false, reach: 0.34, corners: [[s, 1], [s, -1]] }); // cut short and plain
  const a = room ? 0 : -BW, front = f.at(0, Z);
  panel(front, a + 0.17, a + BW - 0.17, F, w.top - 0.3, { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.3, side: 0.62, top: 0.78, paper: '#6d6558', leaf: '#3f322a', wood: DARK, fill: WHITE });
  const wall = f.at(0, 0, s * Math.PI / 2); // inner face of the room towards the open bay
  bz.reduce((z, b) => { panel(wall, z + 0.12, z + b - 0.12, F, w.top - 0.2, b === 3 ? { t: 'door', n: 4, kind: 'grid', foot: 0.28, top: 0.8, leaf: '#4f3b30', wood: DARK, fill: WHITE, paper: '#cfc5ac' } : { ...infill, posts: 1 }); return z + b; }, -Z);
  openRoof(f, w, { [s > 0 ? 'x0' : 'x1']: 0, wood: '#77594a', carved: '#6f8a74', plaster: '#d9cfb8', frames: [s * 0.1] });
  deck(f, [-w.X, w.X], [-Z, Z], F, { hex: '#8f7458', along: 'x', gap: 0.45, edges: 's' + outer, under: false });
  hollow(front, -w.X, w.X, Y, F - 0.1, -0.12); hollow(f.at(s * w.X, 0, s * Math.PI / 2), -Z, Z, Y, F - 0.1, -0.12);
  for (const x of w.S.s.P) front.box(x - 0.55, x + 0.55, Y, F - 0.16, -0.1, 0.12, WHITE, { skip: 'nb', low: 0.8 });
}
deck(k, [-XM, XM], [Z - bz[2], Z], F, { hex: '#8f7458', along: 'x', gap: 0.45, edges: 's', under: false }); hollow(k.at(0, Z), -XM, XM, Y, F - 0.1, -0.12);
apron(M.S.n, Y, F, { hex: WHITE });

// ---- two low terraces of field stones with grass between them, stone steps on the axis ----------------------------------
const EX = xw + BW + 1.5, z1 = Z + 1.7, z2 = z1 + 2.6, low = Math.min(ground(-EX, z2), ground(EX, z2)), half = Y / 2, base = Math.min(-0.3, low);
const rock = { size: 1.3, row: 0.27, hex: '#a08c6c', joint: '#6f614b', amt: 0.24, faces: 'sew' };
terrace(k, -EX, EX, -Z - 1.5, z1, Y, { ...rock, bottom: s => (s === 's' ? half - 0.1 : -0.2), top: '#b7a27c' });
terrace(k, -EX - 1, EX + 1, -Z - 1.5, z2, half, { ...rock, bottom: base, top: '#a39a62' });
steps(k.at(0, z1), 2.6, Y, half, { cheek: '', tread: 0.34, hex: '#b3a488' }); steps(k.at(0, z2), 2.8, half, 0, { cheek: '', tread: 0.36, hex: '#b3a488' });
floor(k, -1.3, 1.3, z1 + 0.6, z2 - 0.05, half + 0.02, '#b9aa8c');
steps(k.at(0, Z + 0.05), 1.5, F, Y, { cheek: '', tread: 0.3, rise: 0.2 });
bush(k, EX + 0.1, z2 - 1.1, half, 0.9, { h: 1, seed: 4 });
oldTree(k, 9.2, -9.4, 0.5, { h: 12, r: 4.6, girth: 0.55, seed: 3, midHex: '#6d7747', sunHex: '#8b9258' });

await publish(k, {
  id: 'suncheon-nagan-gaeksa', name: '낙안객사', en: 'Nagan Guesthouse, Suncheon', gu: '순천', enGu: 'Suncheon', ...at, code: '21-0001700000000-36', level: 57.2,
  footprint: [[-EX - 1.3, -Z - 2], [EX + 1.3, -Z - 2], [EX + 1.3, z2 + 0.9], [-EX - 1.3, z2 + 0.9]],
  coll: [[-EX - 1, EX + 1, -Z - 1.5, z2, half], [-EX, EX, -Z - 1.5, z1, Y], [-xw - BW, xw + BW, -Z, Z, F], [-xw, xw, -Z, Z - bz[2], M.top], ...[-1, 1].map(s => [s > 0 ? XM : -xw, s > 0 ? xw : -XM, Z - bz[2], Z, M.top]), [-1.4, 1.4, z2, z2 + 0.4, half / 2], [-0.75, 0.75, Z, Z + 0.55, Y + 0.3]],
  notes: {
    documented: 'a front of 7 bays and a depth of 3, the main part of 3 bays under a gable roof, wings on both sides with hip and gable roofs, lotus and bud ornaments on the front brackets of the main part, plain cut heads on the wings, faded paint.',
    seen: 'brown red columns, white plaster, the open porch with dark lattice doors behind it, one window beside each end of the porch, open end bays, two low stone terraces with steps, a shrub and old trees behind.',
    estimated: 'place and heading (no outline is mapped at the official point, the heading follows the streets of the walled town), bay widths, heights, rear side, inner frames and partitions.',
    left: 'the ceiling timbers of the main part and the dragon painted beams.',
  },
});
