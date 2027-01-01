// Simgok Academy in Yongin: outer gate, lecture hall, inner gate and shrine on one line, the hall in front and the shrine behind it on a higher court.
// Mapped: the lecture hall (11.5 by 8.5 m, eaves) and the shrine (9.5 by 8 m) 23 m behind it, both facing west, and a side building on
// either side of the lawn. Gates and walls are placed after the aerial photographs.
import { terrace } from '../halls-south/parts-yard.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { apron, tallStone } from '../gwana-west/parts-base.mjs';
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { block, posts, publish, quad, start, stair } from './parts-site.mjs';
import { beamEnds, gabled, sideRange } from './parts-hall.mjs';
import { gate3 } from './parts-gate.mjs';
import { panelLeaves } from './parts-doors.mjs';
import { shift, yard } from './parts-yard.mjs';

const at = { lat: 37.305773, lon: 127.076621, ry: -1.534 };
const RED = '#a5392b', DEEP = '#7c2a21', GREEN = '#2f8a70', JADE = '#4a9c82', WHITE = '#e8e4da', BARE = '#7b5a42', ROCK = '#a79f90';
const { k } = start({ ...at, seed: 530, wood: 'painted', tint: { timber: RED, timberDark: DEEP, red: '#a03f2e', redDark: DEEP, green: GREEN, greenHi: '#5fae92', soffit: '#7fa391', board: DEEP, plaster: WHITE } });
const X = 8, XW = -9.7, Y0 = 0.5, YS = 2.8, ZO = 15.4, ZI = -14.4, ZS = -22.9, r = 0.19;

// ---- lecture hall: every bay on every side shut with red boards over green panels, a plastered ridge ------------------------------------------------------
const Y = Y0 + 0.65, bx = [2.95, 3.1, 2.95], bz = [2, 2, 2];
const h = rangeHall(k, { bx, bz, y: Y, H: 3.05, B: 0.4, r, col: RED, beam: GREEN, plateCol: DEEP, zone: '#b9a98a', stone: null, foot: 0.02 },
  { over: 1.28, rise: 2.85, lift: 0.52, split: 0.44, double: true, plasterRidge: true, rafters: 0.76, course: 0.54, rearCourse: 1.1, rows: 2, gable: RED, tiles: 's', tileHex: '#b9b9b2' });
const pal = { seat: GREEN, wing: JADE, arm: RED, block: '#c9a35a', beam: '#6fae96' };
headRow(k, h, { sides: 's', wings: 1, reach: 0.36, fine: false, corners: [[1, 1], [-1, 1]], pal });
for (const s of 'sewn') {
  const { f, d, P } = h.S[s], w = f.at(0, d), lo = Y + 0.38, hi = h.top - 0.34;
  apron(h.S[s], Y - 0.02, lo, { hex: WHITE, holes: 0, proud: 0.04 });
  for (const x of P) tallStone(f, x, d, Y - 0.06, Y + 0.32, { r: 0.33, hex: ROCK, n: 6 });
  P.slice(1).forEach((x, i) => {
    const a = P[i] + r * 0.8, b = x - r * 0.8, m = (a + b) / 2, half = Math.min(1.02, (b - a) / 2 - 0.3), sill = lo + 0.62, head = hi - 0.28;
    quad(w, a, b, lo, hi, 0, w.v(GREEN, 0.05)); quad(w, a, b, head + 0.1, hi, 0.01, DEEP);
    for (const y of [lo + 0.07, sill - 0.1, head + 0.05]) w.box(a, b, y - 0.08, y + 0.08, 0, 0.1, RED, { skip: 'new' });
    for (const q of [-1, 1]) { w.box(m + q * (half + 0.07) - 0.07, m + q * (half + 0.07) + 0.07, lo, head, 0, 0.09, RED, { skip: 'nbt' }); quad(w, m + q * half / 2 - half / 2 + 0.09, m + q * half / 2 + half / 2 - 0.09, lo + 0.18, sill - 0.2, 0.012, JADE); }
    panelLeaves(w, m - half, m + half, sill, head, { n: 2, cols: 1, rows: s === 'n' ? 1 : 2, leaf: '#b0402f', frame: 0 });
    if (s !== 'n') for (const q of [-1, 1]) quad(w, m + q * 0.1 - 0.035, m + q * 0.1 + 0.035, (sill + head) / 2 - 0.09, (sill + head) / 2 + 0.09, 0.045, '#2a2623');
  });
}
const T1 = h.Z + 1.55, base = { faces: 'sew', size: 1, row: 0.36, hex: '#a89b86', amt: 0.28, top: '#d3cfc4', deep: 0 };
terrace(k, -h.X - 1.35, h.X + 1.35, -h.Z - 1.2, T1, Y, { bottom: Y0, ...base });
const step = [[1.05, 1.5], [-3.3, 1.1]].flatMap(([x, w]) => stair(k, { x, z: T1, w, y1: Y, y0: Y0, rise: 0.22, tread: 0.42, hex: '#b5aa96', deep: 0.2 })); k.box(0.35, 1.75, Y, Y + 0.24, h.Z + 0.3, h.Z + 0.85, '#b5a892');

// ---- shrine: green doors behind an open aisle, brick coloured fire walls on the sides -----------------------------------------------------------------------
const s = k.at(0, ZS), FS = YS + 0.55, sb = [2.6, 2.7, 2.6], sill = { t: 'wall', fill: '#c9b48c', wood: RED, rails: [0.5] };
const S = gabled(s, { bx: sb, bz: [4.1, 1.4], y: FS, H: 2.95, B: 0.34, r: 0.18, col: RED, beam: GREEN, plateCol: DEEP, zone: '#cdbf9c', foot: 0.02, stone: null, colN: 7, inner: [[1, 1], [2, 1]], fill: { n: [sill], e: [null, sill], w: [sill, null] } },
  { out: 0.95, over: 1.25, rise: 2.55, lift: 0.28, boards: RED, drop: t => 0.35 + 0.12 * t * t, rafters: 0.72, course: 0.52, rearCourse: 1.2, rows: 2, tileHex: '#b9b9b2' });
beamEnds(S, { sides: 's', hex: JADE });
for (const x of S.S.s.P) tallStone(s, x, S.Z, FS - 0.06, FS + 0.24, { r: 0.28, hex: ROCK, n: 6 });
S.S.s.P.slice(1).forEach((x, i) => panel(s.at(0, S.Z - 1.4), S.S.s.P[i] + 0.16, x - 0.16, FS, S.top - 0.1, { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.12, top: 0.82, side: 0.32, leaf: GREEN, board: JADE, wood: RED, fill: '#d8b56a', over: '#c9654a', paper: '#bcd3c2' }));
for (const q of [1, -1]) { // low fire wall of tiles laid in mortar
  const f = s.at(q * (S.X + 0.12), 0, q * Math.PI / 2), [a, b] = q > 0 ? [1.5 - S.Z, S.Z] : [-S.Z, S.Z - 1.5]; f.box(a, b, FS, FS + 1.45, -0.1, 0.12, '#b98f63', { skip: 'n' });
  for (let i = 0; i < 4; i++) quad(f, a + 0.08, b - 0.08, FS + 0.18 + i * 0.32, FS + 0.26 + i * 0.32, 0.125, '#d9c7a2');
}
terrace(s, -S.X - 1.1, S.X + 1.1, -S.Z - 0.7, S.Z + 1, FS, { bottom: YS, ...base, faces: 's', size: 1.2, row: 0.4 });
const court = yard(k, { x0: -7.3, x1: 7.3, z0: -28, z1: ZI + 1.5, y: YS, low: 0, faces: 'sw', size: 1.7, row: 0.7, hex: ROCK, top: '#b7aa8d', body: '#cfc4aa', h: 1.5, seg: 7, gaps: { s: [[-3.55, 3.55]] }, deep: 6 });

// ---- gates with a raised middle: the inner one above a broad flight of dressed steps, the outer one in the front wall ---------------------------------------------
const look = { wood: RED, beam: GREEN, leaf: '#a5392b', rafterCol: '#a03f2e', tip: '#5fae92', gable: DEEP, over: 0.85, out: 0.6, rearDoors: false, course: 0.62, rafters: 0.85, rails: [0.5], lod: 2 };
const I = gate3(k.at(0, ZI, 0, YS), { w: 2.3, s: 2, D: 2.1, H: 2.15, up: 0.5, rise: 1.15, wall: '#cfc4aa', open: [1], ...look });
const O = gate3(k.at(0, ZO, 0, Y0), { w: 2.4, s: 1.95, D: 2.1, H: 2.2, up: 0.65, rise: 1.2, wall: WHITE, open: [1], ...look });
const broad = stair(k, { x: 0, z: ZI + 1.5, w: 6.6, y1: YS, y0: Y0, rise: 0.21, tread: 0.36, hex: '#cfccc4' }), front = stair(k, { x: 0, z: ZO + 1.55, w: 3.4, y1: Y0, y0: 0, rise: 0.17, tread: 0.42, hex: '#bdb7aa' });

// ---- lower court: lawn, slabs from gate to hall, two plain side buildings, old zelkova outside ------------------------------------------------------------------
const look2 = { y: Y0, low: 0, size: 1.4, row: 0.5, hex: ROCK, top: '#7f9650', body: '#d8d2c2', h: 1.6, seg: 8, deep: 5 };
const lower = [...yard(k, { x0: XW, x1: X, z0: ZI + 1.5, z1: 3.2, faces: 'w', walls: 'e', ...look2 }), ...yard(k, { x0: -15.6, x1: 15.6, z0: 3.2, z1: ZO + 1.55, faces: 'sw', walls: 'se', gaps: { s: [[-3.25, 3.25]] }, ...look2 })];
path(k, 0.9, 1, T1 + 1, ZO - 1.4, Y0 + 0.03, { step: 0.95, irregular: true, hex: '#b7b1a3' });
const bare = { t: 'plank', n: 2, sill: 0.12, top: 0.82, side: 0.35, leaf: '#8a674c', wood: BARE, fill: '#ddd5c2' };
for (const q of [1, -1]) sideRange(k.at(q * 13, 9, -q * Math.PI / 2), { bx: [2.6, 2.6, 2.6], bz: [2.6], y: Y0 + 0.2, col: BARE, front: [bare], wall: { t: 'wall', fill: '#ddd5c2', wood: BARE, rails: [0.5] }, boards: '#6d5140', tiles: '', stone: null, lod: 2 });
for (const q of [1, -1]) k.box(q * 13 - 1.6, q * 13 + 1.6, Y0 - 0.1, Y0 + 0.2, 4.6, 13.4, '#a89b86');
oldTree(k, 10.5, 21.5, -0.2, { h: 12.5, r: 4.6, girth: 0.75, seed: 11, bark: '#6f6254' });

await publish(k, {
  id: 'yongin-simgok-seowon', name: '용인 심곡서원', en: 'Simgokseowon Confucian Academy, Yongin', gu: '용인', enGu: 'Yongin', ...at, code: '13-0005300000000-31', level: 84.2, reach: 13,
  footprint: [[-7.8, -28.5], [7.8, -28.5], [7.8, ZI + 1], [X + 0.2, ZI + 1], [X + 0.2, 3], [15.9, 3], [15.9, ZO + 1.9], [2.2, ZO + 1.9], [2.2, ZO + 3.3], [-2.2, ZO + 3.3], [-2.2, ZO + 1.9], [-15.9, ZO + 1.9], [-15.9, 3], [XW - 0.2, 3], [XW - 0.2, ZI + 1], [-7.8, ZI + 1]],
  coll: [...court, ...lower, ...broad, ...front, ...step, [-h.X - 1.35, h.X + 1.35, -h.Z - 1.2, T1, Y], [-h.X - 0.1, h.X + 0.1, -h.Z - 0.1, h.Z + 0.1, h.top], [0.35, 1.75, h.Z + 0.3, h.Z + 0.85, Y + 0.24], ...shift(I.coll, 0, ZI, YS), ...shift(O.coll, 0, ZO, Y0),
    [-S.X - 1.1, S.X + 1.1, ZS - S.Z - 0.7, ZS + S.Z + 1, FS], [-S.X - 0.2, S.X + 0.2, ZS - S.Z, ZS + S.Z - 1.4, S.top], ...posts(S.S.s.P.map(x => [x, ZS + S.Z]), S.top, 0.2),
    ...[1, -1].flatMap(q => [block(q * 13, 9, 1.6, 4.4, Y0 + 0.2), block(q * 13, 9, 1.35, 3.95, 3.4)]), block(10.5, 21.5, 0.7, 0.7, 4)],
  notes: {
    documented: 'the lecture hall in front and the shrine behind it, and an old zelkova of about 500 years in the grounds.',
    seen: 'red timber with green panels, board doors in all bays of the hall, its hip and gable roof with a white plastered ridge and white tile ends, the rubble base, the gabled shrine with green doors behind an open aisle, fire walls on its sides, inner and outer gate with a raised middle roof, the broad flight before the inner gate, a side building at either side of the lawn, tiled walls.',
    estimated: 'bay widths (fitted to the mapped outlines of hall and shrine), all heights, the level of the shrine court, place and size of gates and walls, the look of the side buildings (their places are mapped), rear sides, the place of the zelkova.',
    left: 'name boards, whose characters the pictures do not show, the keeper house north of the hall, the arrow gate and the other trees.',
  },
});
