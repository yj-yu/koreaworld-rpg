// Daeungjeon of Mihwangsa, Haenam: a 3 by 3 bay hall whose paint has worn off, with sea creatures carved on its column bases.
// Documented: bays, hip and gable roof, dapo brackets, lotus bases with turtle and crab under 4 front and 2 side columns.
// From photographs: bare timber, dragon heads on the front columns, two rows of rafters, four leaf lattice doors, dark signboard.
// Mapped: eave outline 16.5 by 12.5 m, front to the west, downhill from the Dalmasan ridge (the ridge itself is terrain).
import { C, KHS, finish, start } from './parts-site.mjs';
import { bracketRow, bracketSet, cornerTongues, dragon, loft, tongue } from './parts-brackets.mjs';
import { hall, signboard } from './parts-hall.mjs';
import { steps, terrace } from './parts-yard.mjs';

const at = { lat: 34.382956, lon: 126.577865, ry: -1.5831 };
const { k, ground } = start({ ...at, seed: 947, wood: 'bare', tint: { timber: '#a08059', red: '#96724c', board: '#8d6c4a', greenHi: '#ab8a60' } });
const PALE = '#b39770', STONE = '#b9b1a2';
const Y = 1.4, H = 3.75, B = 1.45, r = 0.27, bx = [3.7, 4.4, 3.7], bz = [2.75, 2.75, 2.75];

// The flower lattice fills the leaves; the middle bay has four, the side bays three.
const door = n => ({ t: 'door', n, kind: 'flower', foot: 0.2, top: 0.95, studs: true, paper: '#8f7c60', leaf: '#8a6b49', bloom: '#c2a47c', over: C.board });
const wall = { t: 'wall', fill: '#dcd3c0', rails: [0.33, 0.7] };
const side = { t: 'door', n: 2, kind: 'grid', foot: 0.25, side: 0.45, top: 0.86, paper: '#cdbf9f', leaf: '#8a6b49', fill: '#dcd3c0' };
const h = hall(k, {
  bx, bz, y: Y, H, B, r, col: PALE, beam: '#a5855d', zone: '#d8cdb6', over: 2.15, rise: 3.5, stone: null, foot: 0.42, colN: 10,
  fill: { s: [door(3), door(4), door(3)], e: [side, wall, wall], w: [wall, wall, side], n: [wall, { ...side, n: 2 }, wall] },
  roofing: { lift: 0.6, split: 0.45, rows: 4, double: 'all', rafters: 0.7, pitch: 0.45, gable: '#8d6c4a' },
});

// Four tiers in front, three round the rest, without paint.
const wood = { tongue: ['#a98a62', '#b3946b', '#9d7d56'], arm: ['#94744f', '#a3835b'], block: '#b39770' };
bracketRow(h.S.s, h.top + 0.1, B - 0.1, { tiers: 4, colors: wood, step: 0.24, up: 0.26, bud: false }, { between: () => 2, ends: false, every: (i, main) => ({ blocks: main ? true : 'front' }) });
for (const n of ['e', 'w', 'n']) bracketRow(h.S[n], h.top + 0.1, B - 0.1, { tiers: 3, colors: wood, step: 0.3, up: 0.24, blocks: n !== 'n' && 'front' }, { between: () => 1, ends: false });
for (const s of [-1, 1]) bracketSet(k, s * (h.X - 0.9), h.Z, h.top + 0.1, B - 0.1, { tiers: 3, colors: wood, blocks: false });
cornerTongues(k, h.X, h.Z, h.top + 0.1, B - 0.1, { tiers: 4, colors: wood, up: 0.3 });
for (const x of h.S.s.P) dragon(k, x, h.top - 0.02, h.Z + 0.2, 1.25, '#b79a70');
signboard(k, 0, h.top + 0.25, h.Z + 0.75, { w: 1.25, h: 1.15, n: 4, tilt: 0.3, frame: '#4b3a2b' });

// ---- carved bases ---------------------------------------------------------------------------------------------------
function lotus(f, y) {
  f.cyl(0, 0, y - 0.05, y + 0.1, 0.62, 0.6, 10, STONE, { cap: true, low: 0.8 });
  for (let i = 0; i < 10; i++) { const p = f.at(0, 0, i * Math.PI / 5), c = p.v(STONE, 0.08), d = c.map(v => v * 0.7); p.poly([[-0.17, y + 0.1, 0.55], [0, y + 0.03, 0.66], [0.17, y + 0.1, 0.55], [0.1, y + 0.36, 0.38], [-0.1, y + 0.36, 0.38]], [d, c, d, c, c]); }
  f.cyl(0, 0, y + 0.34, y + 0.43, 0.41, 0.37, 10, STONE, { cap: true });
}
// Shell, head and four paddles, climbing the stone.
function turtle(f, y) {
  const g = f.at(0, 0.6, 0, y + 0.1);
  g.cyl(0, 0, 0, 0.1, 0.19, 0.11, 8, '#a39b8c', { cap: true, low: 0.6 }); loft(g, 0, [[0.12, 0.05, 0.1, 0.09], [0.24, 0.08, 0.09, 0.08], [0.31, 0.07, 0.04, 0.04]], STONE);
  for (const a of [0.8, 2.3, -0.8, -2.3]) loft(g.at(0, 0, a), 0, [[0.12, 0.03, 0.09, 0.05], [0.27, 0.01, 0.05, 0.03]], STONE);
}
function crab(f, y) {
  const g = f.at(0, 0.6, 0, y + 0.1);
  g.cyl(0, 0, 0, 0.08, 0.17, 0.12, 6, '#a89f8f', { cap: true, low: 0.6 });
  for (const s of [1, -1]) { tongue(g.at(s * 0.1, 0.06, s * 0.7), 0, 0.04, 0, 0.22, 0.03, { w: 0.07, h: 0.07, c: STONE, n: 2 }); for (const a of [1.2, 1.65, 2.1]) loft(g.at(0, 0, s * a), 0, [[0.12, 0.05, 0.035, 0.035], [0.29, 0.01, 0.02, 0.02]], STONE); }
}
h.S.s.P.forEach((x, i) => { const f = k.at(x, h.Z); lotus(f, Y); (i % 2 ? crab : turtle)(f, Y); });
for (const s of [1, -1]) { const f = k.at(s * h.X, h.Z - bz[2], s * Math.PI / 2); lotus(f, Y); (s > 0 ? turtle : crab)(f, Y); }
for (const s of [1, -1]) k.cyl(s * h.X, h.Z - bz[2] - bz[1], Y - 0.06, Y + 0.43, 0.5, 0.36, 6, C.stone, { cap: true });
for (const x of h.S.n.P) k.cyl(x, -h.Z, Y - 0.06, Y + 0.43, 0.5, 0.36, 6, C.stone, { cap: true });

// ---- terrace --------------------------------------------------------------------------------------------------------
// Two tiers take up the 3 m the ground falls under the hall; heights follow the elevation data, the layout is estimated.
const low = ground(0, 10.2) - 0.35, mid = 0.05;
terrace(k, -7.6, 7.6, -5.4, 5.7, Y, { bottom: 0, faces: 'sew', cope: 0.2, size: 0.8, row: 0.42, top: '#a89a80' });
terrace(k, -9.2, 9.2, 5.6, 9.4, mid, { bottom: low, faces: 'sew', size: 0.75, row: 0.4, top: '#a3957b', deep: 5 });
steps(k.at(0, 5.75), 2.6, Y, mid, { cheek: 'slab' });
steps(k.at(0, 9.4), 3, mid, low, { cheek: 'slab' });

await finish(k, {
  id: 'haenam-mihwangsa-daeungjeon', name: '해남 미황사 대웅전', en: 'Daeungjeon Hall of Mihwangsa Temple, Haenam', gu: '해남', enGu: 'Haenam', ...at,
  footprint: [[-9.2, -6.6], [9.2, -6.6], [9.2, 11.6], [-9.2, 11.6]], coll: [[-7.6, 7.6, -5.4, 5.7, Y + H]],
  notes: `Hall modelled from the ${KHS('Treasure 947, 1123609470000')}: 3 by 3 bays, hip and gable roof, dapo brackets, lotus column bases carved with turtle and crab (4 in front, 2 at the sides), hall of 1598 repaired in 1754. Bare weathered timber, dragon heads, double rafters and lattice doors are read from the official photographs. Position, heading and eave size follow the mapped outline (16.5 by 12.5 m). Estimated: bay widths, heights, bracket tiers, which base carries which animal, side and back walls, the two terrace tiers and the strokes on the signboard.`,
});
