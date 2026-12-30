// Lecture hall of Nogang Academy in Nonsan, 1675: five bays by three on long stones, tall round columns, a gabled roof with small roofs on
// posts under both wind boards ("yeong"), which only a few halls of the region still have.
// Mapped: an outline of 17 by 11 m (eaves). The heading follows it and the fall of the ground; the record says the academy looks to the south-west.
import { arm, loft, tongue } from '../halls-south/parts-brackets.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { terrace } from '../halls-south/parts-yard.mjs';
import { rafterCeiling, underside } from '../halls2-south/parts-truss.mjs';
import { stele } from '../houses/parts-yard.mjs';
import { apron } from '../gwana-west/parts-base.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { C, block, floor, posts, publish, quad, start, stair } from './parts-site.mjs';
import { gabled } from './parts-hall.mjs';
import { liftedLeaves } from './parts-doors.mjs';
import { board } from './parts-names.mjs';

const at = { lat: 36.259776, lon: 127.073201, ry: 0.1227 };
const WOOD = '#73513b', DARK = '#543a2b', PALE = '#8d6a4c', WHITE = '#e4ded0', BOARD = '#5b626a';
const { k } = start({ ...at, seed: 1746, wood: 'bare', tint: { timber: WOOD, timberDark: DARK, red: '#7c563d', redDark: '#4c382c', greenHi: '#a17a55', soffit: '#a88d6c', board: BOARD, plaster: WHITE, stone: '#b7a183', stoneHi: '#c4b394' } });
const Y = 1.05, F = Y + 0.72, bx = [2.95, 2.6, 2.6, 2.6, 2.95], bz = [2.2, 2.4, 1.6], r = 0.23;

// ---- frame and roof -------------------------------------------------------------------------------------------------------------------------------
const white = { t: 'wall', fill: WHITE, wood: WOOD, rails: [0.3, 0.7] }, small = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.34, top: 0.68, side: 0.45, leaf: DARK, wood: WOOD, fill: WHITE };
const h = gabled(k, { bx, bz, y: Y, H: 4.15, B: 0.72, r, col: WOOD, beam: PALE, plateCol: DARK, zone: '#8a6f55', foot: 0.24, colN: 10, stone: '#b3a58d', fill: { e: [null, white, small], w: [small, white, null] } },
  { out: 1.55, over: 1.85, rise: 3.3, lift: 0.36, double: true, rafters: 0.52, course: 0.44, rearCourse: 0.8, boards: BOARD, drop: t => 0.25 + 0.15 * t * t });
const ceil = underside({ eave: h.eave, rise: h.rise, EZ: h.EZ }, 0.34); rafterCeiling(k, { x0: -h.X, x1: h.X, Z: h.Z, top: ceil, plaster: '#e6e1d4', wood: '#6d4531', pitch: 0.42 });
for (const x of [-3.9, -1.3, 1.3, 3.9]) { // long bent beams of the five purlin frame
  k.beam([x, h.top + 0.05, -h.Z], [x, h.top + 0.2, 0], 0.42, 0.5, '#7d5239', { ends: '' }); k.beam([x, h.top + 0.2, 0], [x, h.top + 0.05, h.Z], 0.42, 0.5, '#7d5239', { ends: '' });
  k.beam([x, h.top + 1.4, -1.7], [x, h.top + 1.4, 1.7], 0.26, 0.32, '#6d4531', { ends: 'both' });
}
for (const z of [-1.6, 0, 1.6]) k.beam([-h.X, ceil(z) - 0.2, z], [h.X, ceil(z) - 0.2, z], 0.24, 0.26, '#6d4531', { ends: '' });

// ---- column heads: one step of brackets with three tongues, the two lower ones with a bud and a flower on them, the upper one a scroll ---------------
const bud = (f, x, y, z, s) => loft(f, x, [[z, y, 0.05 * s, 0.05 * s], [z + 0.07 * s, y + 0.07 * s, 0.16 * s, 0.15 * s], [z + 0.2 * s, y + 0.16 * s, 0.03, 0.03]], '#a67a55', { cap: false });
function head(f, x, d, fine) {
  const y = h.top; f.box(x - 0.22, x + 0.22, y, y + 0.15, d - 0.02, d + 0.24, DARK, { skip: 'nt', low: 0.6 });
  tongue(f, x, y + 0.02, d + 0.05, 0.58, 0.16, { w: 0.14, h: 0.2, c: PALE, n: fine ? 3 : 1 }); tongue(f, x, y + 0.25, d + 0.05, 0.74, 0.17, { w: 0.14, h: 0.2, c: '#7d5b42', n: fine ? 3 : 1 });
  tongue(f, x, y + 0.5, d + 0.05, 0.78, -0.18, { w: 0.15, h: 0.24, c: PALE, n: fine ? 3 : 1 });
  arm(f, x, y + 0.2, d + 0.1, 0.52, '#7d5b42', '#8d6a4c', { h: 0.15, blocks: fine && 'front' }); arm(f, x, y + 0.45, d + 0.42, 0.44, '#7d5b42', '#8d6a4c', { h: 0.14, blocks: fine && 'front' });
  if (fine) { bud(f, x, y + 0.24, d + 0.6, 1); bud(f, x, y + 0.48, d + 0.74, 1.15); }
}
h.S.s.P.forEach(x => head(k, x, h.Z, true)); h.S.n.P.forEach(x => head(h.S.n.f, x, h.Z, false));
for (const [f, kind] of [[k, 1], [h.S.n.f, 0]]) f === k ? h.S.s.P.slice(1).forEach((x, i) => { // carved boards in front, plain blocks behind
  const m = (x + h.S.s.P[i]) / 2, y = h.top + 0.02, P = [[-0.2, 0], [0.2, 0], [0.46, 0.2], [0.34, 0.34], [0.5, 0.5], [0.24, 0.66], [-0.24, 0.66], [-0.5, 0.5], [-0.34, 0.34], [-0.46, 0.2]];
  f.poly(P.map(([u, v]) => [m + u, y + v, h.Z + 0.06]), f.v('#96704f', 0.05)); f.poly(Array.from({ length: 6 }, (_, j) => [m + 0.13 * Math.cos(j * Math.PI / 3), y + 0.33 + 0.13 * Math.sin(j * Math.PI / 3), h.Z + 0.075]), DARK);
}) : h.S.n.P.slice(1).forEach((x, i) => { const m = (x + h.S.n.P[i]) / 2; quad(f, m - 0.2, m + 0.2, h.top + 0.02, h.top + 0.68, h.Z + 0.05, PALE); });

// ---- front: folding lattice doors in all five bays, some of them hung up under the eaves ----------------------------------------------------------------
const up = h.top - 0.36, hi = F + (up - F) * 0.78;
const fold = { t: 'door', n: 4, kind: 'straight', foot: 0.24, sill: 0.08, top: 0.78, leaf: '#6b4c39', wood: WOOD, over: '#7a5a44', paper: '#e9e4d8' };
h.S.s.P.slice(1).forEach((x, i) => {
  const a = h.S.s.P[i] + 0.19, b = x - 0.19, f = k.at(0, h.Z);
  if (i === 1 || i === 2 || i === 3) { f.box(a, b, hi, hi + 0.13, -0.05, 0.08, WOOD, { skip: 'ew' }); quad(f, a, b, hi + 0.13, up, 0, '#6b4e3a'); if (i !== 2) liftedLeaves(f, a, b, hi, 0.05, { len: 1.55, n: 2, wood: '#6b4c39', paper: '#d8d0bd' }); } else panel(f, a, b, F, up, { ...fold, lit: i === 4 });
});
deck(k, [-h.X, h.X], [-h.Z, h.Z], F, { hex: '#8a6648', along: 'z', gap: 0.45, edges: '', under: false });
apron(h.S.s, Y, F - 0.16, { hex: '#a99673', sill: WOOD, high: 0.24, holes: 0, skip: [1, 2, 3], proud: 0.05 }); h.S.s.P.slice(2, 5).forEach((x, i) => { k.box(h.S.s.P[i + 1], x, F - 0.26, F, h.Z - 0.1, h.Z + 0.1, WOOD, { skip: 'new' }); });
apron(h.S.e, Y, F - 0.16, { hex: '#d7d0c0', sill: WOOD, high: 0.24, holes: 0 }); apron(h.S.w, Y, F - 0.16, { hex: '#d7d0c0', sill: WOOD, high: 0.24, holes: 0 }); apron(h.S.n, Y, F - 0.16, { hex: '#d7d0c0', sill: WOOD, high: 0.24, holes: 0 });
for (const s of [1, -1]) { // partitions of the rooms: papered folding leaves in front, lattice doors behind
  const f = k.at(s * 3.9, 0, -s * Math.PI / 2), z = v => (s > 0 ? v : v.map(q => -q).reverse());
  panel(f, ...z([h.Z - 1.6, h.Z - 0.2]), F, up, { t: 'door', n: 2, kind: 'none', foot: 0.02, sill: 0.08, top: 0.78, leaf: DARK, wood: WOOD, fill: WHITE, paper: '#ded6c2' });
  panel(f, ...z([-h.Z + 0.2, h.Z - 1.6]), F, up, { ...fold, over: WHITE, foot: 0.26 });
  f.cyl(s > 0 ? h.Z - 1.6 : 1.6 - h.Z, 0, F, h.top, 0.2, 0.19, 8, WOOD);
  const e = h.S[s > 0 ? 'e' : 'w'], q = s > 0 ? [-h.Z + 0.2, 1.6 - h.Z - 0.2] : [h.Z - 1.4, h.Z - 0.2]; panel(e.f.at(0, e.d), ...q, F, up, { t: 'plank', n: 1, sill: 0.08, top: 0.62, leaf: '#7a5a44', wood: WOOD, fill: '#6b4e3a' });
}
h.S.n.P.slice(1).forEach((x, i) => { const f = h.S.n.f.at(0, h.Z), a = h.S.n.P[i] + 0.19, b = x - 0.19, spec = i % 4 ? { t: 'plank', n: 2, sill: 0.3, top: 0.72, side: 0.4, leaf: '#6b4e3a', wood: WOOD, fill: WHITE, below: WHITE } : white; panel(f, a, b, F, up, spec); panel(k.at(0, -h.Z + 0.04), -b, -a, F, up, spec); });
board(k, '魯岡書院', { y: h.top - 0.12, z: h.Z + 0.9, size: 0.56, lean: 0.22, ground: '#33302d', rim: '#8a7c66' });

// ---- "yeong": a lean-to of tiles on three square posts under each wind board ------------------------------------------------------------------------------
const reach = 1.75, yi = h.top - 0.05, yo = yi - 0.72, zl = h.Z + 0.95;
for (const s of [1, -1]) {
  const f = k.at(s * h.X, 0, s * Math.PI / 2), n = 14, Yt = (z, x) => yi + (yo - yi) * z / (reach + 0.45) + 0.16 * Math.abs(x / zl) ** 4 * (z / reach);
  for (let i = 0; i < n; i++) {
    const a = -zl + 2 * zl * i / n, b = -zl + 2 * zl * (i + 1) / n, e = reach + 0.45, c = f.v(C.tile, 0.15), d = f.v(C.tileHi, 0.12);
    f.poly([[a, Yt(e, a), e], [b, Yt(e, b), e], [b, Yt(0, b), 0], [a, Yt(0, a), 0]], [c, d, d, c]); f.poly([[b, Yt(e, b) - 0.12, e], [a, Yt(e, a) - 0.12, e], [a, Yt(0, a) - 0.12, 0], [b, Yt(0, b) - 0.12, 0]], f.v(C.soffit, 0.04).map(v => v * 0.6));
    f.poly([[a, Yt(e, a) - 0.12, e], [b, Yt(e, b) - 0.12, e], [b, Yt(e, b), e], [a, Yt(e, a), e]], '#8b8d8a');
    f.spar([(a + b) / 2, yi - 0.2, 0], [(a + b) / 2, Yt(e, a) - 0.2, e - 0.1], 0.1, 0.12, WOOD, PALE);
  }
  for (const q of [1, -1]) f.beam([q * zl, Yt(0, zl) + 0.08, 0], [q * zl, Yt(reach + 0.45, zl) + 0.08, reach + 0.48], 0.24, 0.24, C.ridge, { under: false, endCol: C.mortar });
  f.box(-zl, zl, yi - 0.04, yi + 0.14, 0, 0.2, C.ridge, { skip: 'nb' });
  for (const z of [-h.Z - 0.3, 0, h.Z + 0.3]) { f.box(z - 0.2, z + 0.2, Y - 0.05, Y + 0.3, reach - 0.2, reach + 0.2, '#a99e8b', { low: 0.8 }); f.box(z - 0.1, z + 0.1, Y + 0.3, yo + 0.02, reach - 0.1, reach + 0.1, WOOD, { skip: 'tb', low: 0.8 }); f.beam([z, yo - 0.1, 0], [z, yo - 0.1, reach + 0.1], 0.12, 0.18, PALE, { ends: 'q' }); }
  f.beam([-zl + 0.2, yo + 0.02, reach], [zl - 0.2, yo + 0.02, reach], 0.14, 0.18, PALE, { ends: 'both' });
}

// ---- base of long stones, two flights with second flights up to the floor, stele, raised ground with a flight behind ------------------------------------------
const TX = h.X + reach + 0.65, T1 = h.Z + 1.9;
terrace(k, -TX, TX, -h.Z - 1.1, T1, Y, { faces: 'sew', size: 1.5, row: 0.42, dressed: true, hex: '#b59b79', cope: 0.2, copeHex: '#c0aa88', amt: 0.18, top: '#c3b59b' });
const low = [-2.6, 2.6].flatMap(x => stair(k, { x, z: T1, w: 1.35, y1: Y, y0: 0, rise: 0.21, tread: 0.32, hex: '#b9ae9c' }));
const high = [-2.6, 2.6].flatMap(x => stair(k, { x, z: h.Z + 0.12, w: 1.2, y1: F - 0.02, y0: Y, rise: 0.18, tread: 0.3, hex: '#d0cbc0', deep: 0.1 }));
k.box(-9.7, -8.7, -0.5, 0.35, 6.8, 7.8, '#c9c7c0'); stele(k, -9.2, 7.3, 0.35, { w: 0.6, h: 1.5, t: 0.26, hex: '#3c3f41' }); k.box(-9.62, -8.78, 1.8, 2.1, 7, 7.6, '#c9c7c0', { skip: '' });
floor(k, -TX - 0.6, TX + 0.6, T1 + 0.05, 11.4, 0.04, '#c6b594');

await publish(k, {
  id: 'nonsan-nogang-seowon', name: '논산 노강서원 강당', en: 'Lecture Hall of Nogangseowon Confucian Academy, Nonsan', gu: '논산', enGu: 'Nonsan', ...at, code: '12-0017460000000-34', level: 15.1,
  footprint: [[-TX - 0.8, -h.Z - 1.9], [TX + 0.8, -h.Z - 1.9], [TX + 0.8, 11.5], [-TX - 0.8, 11.5]],
  coll: [[-TX, TX, -h.Z - 1.1, T1, Y], [-h.X, h.X, -h.Z, h.Z, F], [-h.X, -3.9, -h.Z, h.Z, h.top], [3.9, h.X, -h.Z, h.Z, h.top], [-3.9, 3.9, -h.Z - 0.12, -h.Z + 0.12, h.top], ...low, ...high, ...posts([-3.9, -1.3, 1.3, 3.9].map(x => [x, h.Z]), h.top, 0.23),
    ...posts([-1, 1].flatMap(s => [-h.Z - 0.3, 0, h.Z + 0.3].map(z => [s * (h.X + reach), z])), yo, 0.2), block(-9.2, 7.3, 0.5, 0.5, 2.1), [-TX - 0.6, TX + 0.6, T1 + 0.05, 11.4, 0.04]],
  notes: {
    documented: 'five bays by three with an aisle in front, the end bays wider than the three equal bays of the open hall, four-leaf lattice doors with a boarded foot in the front bays, papered folding leaves between hall and rooms, a base of long stones, natural column stones and tall round columns, one step of brackets with three tongues, bud and flower on the lower two, carved boards between the columns in front and plain blocks behind, double eaves on a gabled roof, the short extra roofs under the wind boards on square posts and stones, long beams under five purlins.',
    seen: 'warm bare timber, grey wind boards, white plaster on the sides and behind, the doors of three bays opened, two flights of steps and two more up to the floor, the name board, a dark stele on a white base left of the hall.',
    estimated: 'bay widths (fitted to the mapped outline of 17 by 11 m), heights, rear windows, leaves that hang under the eaves, the strokes on the board. The heading is that of the mapped outline.',
    left: 'the red arrow gate, the outer gate, both study halls, the three inner gates and the shrine that the record also describes.',
  },
});
