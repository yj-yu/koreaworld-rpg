// County school of Seongju: shrine hall (Daeseongjeon) on the right and lecture hall (Myeongnyundang) on the left, side by side on the foot of the hill.
// Mapped: one outline of 15 by 13.5 m, the eaves of the shrine hall. The lecture hall is placed beside it so that the official point falls between the two.
import { bracketRow } from '../halls-south/parts-brackets.mjs';
import { terrace } from '../halls-south/parts-yard.mjs';
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { block, floor, publish, quad, start, stair } from './parts-site.mjs';
import { beamEnds, gabled, sideRange } from './parts-hall.mjs';
import { rooms } from './parts-rooms.mjs';
import { panelLeaves } from './parts-doors.mjs';
import { board } from './parts-names.mjs';

const at = { lat: 35.927111, lon: 128.290459, ry: -0.3436 };
const WOOD = '#6d4a35', DARK = '#4c382b', WHITE = '#e9e7e1', OCHRE = '#c08a4e', BLUE = '#5d6a70';
const { k } = start({ ...at, seed: 1575, wood: 'dark', tint: { timber: WOOD, red: '#6a4a36', soffit: '#7d6a55', plaster: WHITE, stoneHi: '#aba498' } });
const D = [11.5, -2], M = [-9.2, -0.6];

// ---- shrine hall: three bays by three, bracket sets on and between the columns, white panels round board doors --------------------------------------
{
  const f = k.at(...D), Y = 0.85, side = { t: 'wall', fill: WHITE, wood: WOOD, rails: [0.5], posts: 1 };
  const h = gabled(f, { bx: [3.35, 3.8, 3.35], bz: [2.95, 2.9, 2.95], y: Y, H: 3.35, B: 1.0, r: 0.25, col: WOOD, beam: BLUE, plateCol: DARK, zone: '#8d9490', foot: 0.12, stone: '#a8a093', fill: { n: [side], e: [side], w: [side] } },
    { out: 2, over: 2.1, rise: 3.7, lift: 0.42, double: true, rafters: 0.68, course: 0.48, rearCourse: 1.1, rows: 2, boards: '#5f4a3a', drop: t => 0.7 + 0.2 * t * t });
  const set = { tiers: 2, step: 0.33, up: 0.24, wide: 0.44, seat: DARK, colors: { tongue: ['#5b4738', '#6a5341'], arm: ['#5f5448', '#54463a'], block: '#77624e' }, blocks: 'front', n: 2 };
  bracketRow(h.S.s, h.top + 0.06, 0.92, set, { between: () => 2 });
  bracketRow(h.S.n, h.top + 0.06, 0.92, { ...set, blocks: false, n: 1 }, { between: () => 1 });
  h.S.s.P.slice(1).forEach((x, i) => {
    const a = h.S.s.P[i] + 0.2, b = x - 0.2, g = f.at(0, h.Z), [p, q] = [[b - 1.72, b - 0.12], [a + 0.6, b - 0.6], [a + 0.12, a + 1.72]][i], lo = Y + 0.42, hi = h.top - 0.72;
    quad(g, a, b, Y, h.top - 0.34, 0, WHITE); panelLeaves(g, p, q, lo, hi, { cols: 2, rows: 4, wood: WOOD, leaf: '#8f6340' });
    g.box(a, b, hi + 0.1, hi + 0.24, 0, 0.09, WOOD, { skip: 'new' }); g.box(a, b, lo - 0.2, lo - 0.06, 0, 0.1, WOOD, { skip: 'new' });
    quad(g, a, b, hi + 0.24, h.top - 0.32, 0.01, BLUE);
  });
  board(f, '大成殿', { y: h.top - 0.3, z: h.Z + 0.62, size: 0.66, lean: 0.2, rim: '#3b302a' });
  terrace(f, -h.X - 2.6, h.X + 2.6, -h.Z - 1, h.Z + 1.55, Y, { faces: 'sew', size: 1.9, row: 0.4, hex: '#8f897c', cope: 0.16, copeHex: '#9b9486', dressed: true, amt: 0.2, top: '#a59a86' });
}
const steps = [-6.1, 6.1].flatMap(x => stair(k, { x: D[0] + x, z: D[1] + 5.97, w: 1.35, y1: 0.85, y0: 0, rise: 0.21, tread: 0.36, hex: '#a8a194' }));
const clad = { t: 'wall', fill: WHITE, wood: '#7a4436', rails: [0.45] }, dark = { t: 'plank', n: 2, sill: 0.1, top: 0.84, side: 0.4, leaf: '#7a5440', wood: '#7a4436', fill: WHITE };
for (const s of [1, -1]) sideRange(k.at(D[0] + s * 6.7, 10, -s * Math.PI / 2), { bx: [3.3, 3.3], bz: [2.2], y: 0.3, H: 2.2, col: '#7a4436', front: [dark], wall: clad, over: 0.8, tiles: '' });
for (const s of [1, -1]) terrace(k, D[0] + s * 6.7 - 1.7, D[0] + s * 6.7 + 1.7, 6.2, 13.8, 0.3, { faces: 'sew', size: 1.6, row: 0.3, hex: '#8f897c', top: '#a59a86' });

// ---- lecture hall: five bays by three on a high rubble terrace; over the front of the rooms hangs the wall of an attic store --------------------------
const m = k.at(...M), Y = 1.5, F = Y + 0.62, frame = { bx: [2.85, 3.3, 3.5, 3.3, 2.85], bz: [2.6, 2.6, 1.7], y: Y };
const earth = { t: 'wall', fill: OCHRE, wood: WOOD, rails: [0.36, 0.62] };
const h = gabled(m, { ...frame, H: 3.5, B: 0.4, r: 0.22, col: DARK, beam: WOOD, zone: OCHRE, foot: 0.24, stone: '#a59b89', fill: { n: [earth, null, null, null, earth], e: [null, earth, earth], w: [earth, earth, null] } },
  { out: 1.45, over: 1.7, rise: 3.35, lift: 0.34, rafters: 0.76, course: 0.5, rearCourse: 1.1, rows: 2, boards: '#5f4a3a', drop: () => 0.5, tiles: 's' });
beamEnds(h, { hex: WOOD });
const R = rooms(m, h, frame, F, {
  r: 0.22, wood: DARK, fill: '#a98d6a', aisle: { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.16, top: 0.66, side: 0.5, leaf: '#5b4435', wood: WOOD, fill: OCHRE, paper: '#8d8470' },
  inner: [{ t: 'door', n: 4, kind: 'grid', foot: 0.3, sill: 0.08, top: 0.7, leaf: '#5b4435', wood: DARK, fill: '#a98d6a', paper: '#b3a688' }, { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.08, top: 0.7, side: 0.4, leaf: '#5b4435', wood: DARK, fill: '#a98d6a', paper: '#b3a688' }],
  rear: () => ({ w: 1.7, sill: 0.45, head: 2.1, leaf: '#6a4c38', rail: [0.3, 2.25], cols: 1, rows: 2 }), timber: '#5b4636', beam: [0.32, 0.4], pitch: 0.8,
});
for (const [a, b] of [[-h.X, R.x0], [R.x1, h.X]]) { // attic over the aisle in front of the rooms
  const f = m.at(0, h.Z), lo = F + 1.75; quad(f, a + 0.2, b - 0.2, lo, h.top - 0.3, 0, OCHRE); quad(f.at(0, -0.06, Math.PI), -b + 0.2, -a - 0.2, lo, h.top - 0.3, 0, OCHRE); f.box(a + 0.15, b - 0.15, lo - 0.12, lo + 0.04, -0.1, 0.08, WOOD, { skip: 'ew' });
}
board(m, '明倫堂', { y: h.top - 1.05, z: -h.Z + 0.35, size: 0.6, lean: 0.12, rim: '#3b302a' });
const T = [-h.X - 2, h.X + 1.9, -h.Z - 1, h.Z + 1.35];
terrace(m, ...T, Y, { faces: 'swe', size: 1, row: 0.42, hex: '#c0ab90', amt: 0.24, top: '#ab9d87' });
const climb = [[0, 1.25], [-h.X - 0.9, 1.9]].flatMap(([x, w]) => stair(k, { x: M[0] + x, z: M[1] + T[3], w, y1: Y, y0: 0, rise: 0.24, tread: 0.3, hex: '#b3ab9d' }));

// ---- tiled walls: between the two courts, along both sides and up the bank behind -----------------------------------------------------------------
const back = -8.6, front = 14.2, W = -20.6, E = 21, mid = 2.6;
for (const line of [[[W, front, 0], [W, back, 0.4]], [[W, back, 0.6], [mid, back, 0.9], [E, back, 0.6]], [[E, back, 0.4], [E, front, 0]], [[mid, back, 0.4], [mid, front, 0]]]) wall(k, line, { h: 1.7, seg: 6, body: '#d8cfbd', deep: 7 });
floor(k, mid, E, 4.3, front, 0.03, '#7f9650'); floor(k, W, mid, 4.8, front, 0.03, '#b5a88f');

await publish(k, {
  id: 'seongju-hyanggyo', name: '성주향교 대성전 및 명륜당', en: 'Daeseongjeon and Myeongnyundang, Seongju County School', gu: '성주', enGu: 'Seongju', ...at, code: '12-0015750000000-37', level: 50.1,
  footprint: [[W - 0.6, back - 0.6], [E + 0.6, back - 0.6], [E + 0.6, front + 0.2], [W - 0.6, front + 0.2]],
  coll: [block(D[0], D[1] + 0.28, 7.85, 5.68, 0.85), block(...D, 5.4, 4.55, 4.2), ...steps, ...[1, -1].flatMap(s => [block(D[0] + s * 6.7, 10, 1.7, 3.8, 0.3), block(D[0] + s * 6.7, 10, 1.2, 3.4, 2.5)]),
    [M[0] + T[0], M[0] + T[1], M[1] + T[2], M[1] + T[3], Y], ...R.coll.map(([a, b, c, d, y]) => [a + M[0], b + M[0], c + M[1], d + M[1], y]), ...climb,
    block(W, (back + front) / 2, 0.25, (front - back) / 2, 1.9), block(E, (back + front) / 2, 0.25, (front - back) / 2, 1.9), block(mid, (back + front) / 2, 0.25, (front - back) / 2, 1.9), block((W + E) / 2, back, (E - W) / 2, 0.25, 2.4), [mid, E, 4.3, front, 0.03], [W, mid, 4.8, front, 0.03]],
  notes: {
    documented: 'the lecture hall on the left and the shrine hall on the right as seen from the front, bracket sets on and between the columns of the shrine hall, the lecture hall with an aisle in front, a boarded hall in the middle, a heated room on either side with an attic store above, and a gabled roof. Three by three bays with a gabled roof for the shrine hall, two steps of brackets, and five by three bays for the lecture hall come from the Encyclopedia of Korean Culture (https://encykorea.aks.ac.kr/Article/E0069099).',
    seen: 'bare dark timber, white panels round brown board doors, blue grey lintels, the signboard of the shrine hall, its low terrace of long stones with steps at both ends, the high rubble terrace of the lecture hall with one narrow flight, ochre walls, side halls in the shrine court, tiled walls.',
    estimated: 'bay widths (those of the shrine hall fitted to its mapped outline of 15 by 13.5 m), all heights, the exact place of the lecture hall, its rear and the doors inside, size of the side halls, the course of the walls, the strokes on the boards.',
    left: 'gates and the caretaker house.',
  },
});
