// Magistrate's hall of Gimje, 1667: 7 by 4 bays, a hip and gable roof, the same lattice doors on all four sides, a dressed stone terrace.
// Mapped: one outline of 21.5 by 13 m (eaves) at the official point.
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, steps, terrace } from '../halls-south/parts-yard.mjs';
import { notice } from '../industry/parts-fence.mjs';
import { bush, oldTree, stele } from '../houses/parts-yard.mjs';
import { publish, start } from './parts-site.mjs';
import { apron } from './parts-base.mjs';
import { headRow } from './parts-heads.mjs';
import { rangeHall } from './parts-frame.mjs';

const at = { lat: 35.800824, lon: 126.882012, ry: 0.3682 };
const WOOD = '#4e3528', LEAF = '#5a3f30', WHITE = '#e3ded2';
const { k } = start({ ...at, seed: 60, wood: 'dark', tint: { timber: WOOD, red: '#7a4a34', redDark: '#4a2d22', green: '#51382a', greenHi: '#a8794f', soffit: '#7a6048', stone: '#b7a27c', stoneHi: '#c6b797' } });
const Y = 0.92, F = Y + 0.42, B = 2.61, bx = Array(7).fill(B), bz = [2.2, 2.65, 2.65, 2.2];

// ---- hall: every bay holds four lattice leaves with an upright grid; the doors stand in the middle of the front and at the left of the rear ----
const lattice = { t: 'window', n: 4, kind: 'none', foot: 0, sill: 0.2, top: 0.84, leaf: LEAF, wood: WOOD, paper: '#a3957c', fill: WOOD, below: '#59402f', over: '#5a4232' };
const door = { ...lattice, t: 'door', sill: 0.06, foot: 0.24, board: '#523829' };
const row = (n, at) => Array.from({ length: n }, (_, i) => (i === at ? door : lattice));
const h = rangeHall(k, { bx, bz, y: Y, H: 3.3, B: 0.5, r: 0.2, col: WOOD, beam: '#553b2c', plateCol: '#5e3f2e', zone: '#6b4c38', foot: 0.12, colN: 9 },
  { over: 1.65, rise: 3.45, lift: 0.6, double: true, gable: '#cfc9bb', tiles: 'sew', split: 0.42 });
// Upright bars and two paper bands: the photograph shows panes in three rows, the middle one lighter.
const fields = { s: row(7, 3), e: row(4, -1), n: row(7, 5), w: row(4, -1) };
for (const [side, specs] of Object.entries(fields)) {
  const { f, d, P } = h.S[side], g = f.at(0, d);
  specs.forEach((spec, i) => {
    const a = P[i] + 0.18, b = P[i + 1] - 0.18, lit = side === 's' && i > 4; panel(g, a, b, F, h.top - 0.32, { ...spec, lit });
    if (side === 'n' && spec !== door) return;
    const H = h.top - 0.32 - F, y0 = F + H * (spec === door ? 0.32 : 0.23), y1 = F + H * 0.81, w = (b - a) / 4, bar = g.v('#3f2b20', 0.05);
    for (let j = 0; j < 4; j++) for (const u of [0.36, 0.64]) { const x = a + w * (j + u); g.poly([[x - 0.02, y0, 0.05], [x + 0.02, y0, 0.05], [x + 0.02, y1, 0.05], [x - 0.02, y1, 0.05]], bar); }
    for (const v of [0.34, 0.66]) g.box(a, b, y0 + (y1 - y0) * v - 0.03, y0 + (y1 - y0) * v + 0.03, 0.03, 0.075, bar, { skip: 'newb' });
  });
}
for (const s of 'sewn') apron(h.S[s], Y, F, { hex: WHITE, sill: WOOD, high: 0.12, holes: s === 'n' ? 0 : 1 });
const pal = { seat: '#4a3226', wing: '#6a4a36', wing2: '#6a4a36', arm: '#60422f', block: '#785640', beam: '#573a2a' };
headRow(k, h, { pal, sides: 's', between: 1, board: { hex: '#6d4d39', w: 0.36 }, reach: 0.46 });
headRow(k, h, { pal, sides: 'ewn', fine: false, wings: 1, reach: 0.4, corners: [] });

// ---- terrace of long yellow stones in two courses, steps left of the middle and at the right end ------------------------
const EX = h.X + 1.95, EZ = h.Z + 1.95;
terrace(k, -EX, EX, -EZ, EZ, Y, { bottom: 0, faces: 'sew', size: 1.35, row: 0.44, dressed: true, cope: 0.08, hex: '#bd9f6d', copeHex: '#c9b48c', joint: '#8a7452', amt: 0.24, top: '#c7b594' });
stoneFace(k.at(0, 0, Math.PI), -EX, EX, 0, Y - 0.08, EZ + 0.01, { size: 1.9, row: 0.44, dressed: true, hex: '#a8936c', amt: 0.2 });
steps(k.at(-2 * B, EZ), 1.7, Y, 0, { cheek: '', tread: 0.34, hex: '#b9a27a' }); steps(k.at(0, EZ), 1.7, Y, 0, { cheek: '', tread: 0.34, hex: '#b9a27a' });
steps(k.at(EX, h.Z - 1.4, Math.PI / 2), 1.6, Y, 0, { cheek: '', tread: 0.36, hex: '#b39d78' });
steps(k.at(0, h.Z + 0.18), 1.3, F + 0.1, Y, { cheek: '', tread: 0.3, rise: 0.26 });
notice(k, -EX - 0.4, EZ + 0.9, 0, { w: 1.1, h: 0.85, foot: 0.75, hex: '#5f7f93', face: '#b9cdd8' }); stele(k, -7.3, EZ + 1.5, 0, { w: 0.32, h: 0.9, t: 0.26, hex: '#d5d2c9' });

// ---- yard wall behind and to the right, planting, old trees ----------------------------------------------------------
wall(k, [[15.2, 8, 0], [15.2, -10.5, 0], [-12.5, -10.5, 0]], { h: 1.75, seg: 2.8, body: '#bda073' });
[[13.4, -2, 1], [13.6, 1.4, 0.8], [13.3, -5.6, 1.15]].forEach(([x, z, r], i) => bush(k, x, z, 0, r, { h: r * 1.05, seed: 20 + i }));
oldTree(k, 13, -9, 0, { h: 11, r: 3.2, girth: 0.4, seed: 8 }); bush(k, -12.6, -3, 0, 1.4, { h: 1.6, seed: 31 });

await publish(k, {
  id: 'gimje-dongheon', name: '김제동헌', en: 'Magistrate Hall of Gimje', gu: '김제', enGu: 'Gimje', ...at, code: '21-0000600000000-35', level: 17.4,
  footprint: [[-14, -10.9], [15.6, -10.9], [15.6, 8.3], [11.5, 9.8], [-11.8, 9.8], [-14, 7]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-h.X - 0.2, h.X + 0.2, -h.Z - 0.2, h.Z + 0.2, h.top], ...[-2 * B, 0].map(x => [x - 0.85, x + 0.85, EZ, EZ + 0.8, Y / 2]), [EX, EX + 0.9, h.Z - 2.2, h.Z - 0.6, Y / 2], [14.95, 15.45, -10.75, 8, 1.75], [-12.5, 15.45, -10.75, -10.25, 1.75]],
  notes: {
    documented: 'a hall first built in 1667, 7 by 4 bays, hip and gable roof, the same doors on all four sides, entrances in the middle bay of the front and at the left of the rear.',
    seen: 'dark unpainted timber, lattice leaves in three rows of panes, the white apron with an air hole in every bay, long yellowish stones of the terrace in courses, steps at the front and the right end, a blue notice, a tiled wall behind.',
    estimated: 'bay widths (fitted to the mapped outline of 21.5 by 13 m), heights, which side is the front of the mapped outline (the south side), the steps at the middle door, rear and left side, course of the wall and trees.',
    left: 'the wooden floor and the heated rooms behind the closed doors.',
  },
});
