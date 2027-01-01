// Jeonghakdang, lecture hall of Geumo Academy in Gumi, rebuilt in 1602: a severe hall with round columns even at the heated rooms, on a high boulder
// terrace above the yard with the two study halls. Mapped: an outline of 15.9 by 7.5 m whose heading the model takes; the ground climbs behind it.
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { apron, tallStone } from '../gwana-west/parts-base.mjs';
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { block, floor, publish, quad, start, stair } from './parts-site.mjs';
import { sideRange } from './parts-hall.mjs';
import { rooms } from './parts-rooms.mjs';
import { boardBay } from './parts-doors.mjs';
import { board } from './parts-names.mjs';

const at = { lat: 36.227651, lon: 128.338656, ry: 0.3927 };
const RED = '#7a4230', DEEP = '#5e3226', WHITE = '#ebe8e1', LEAF = '#824a37', EARTH = '#c08d4f', ROCK = '#a08c74';
const { k } = start({ ...at, seed: 2102, wood: 'bare', tint: { timber: RED, timberDark: DEEP, red: '#7a4735', redDark: '#4d2c22', green: RED, greenHi: '#a5715a', soffit: '#9d8a74', board: '#6d3d2e', plaster: WHITE, stoneHi: '#b5a68f' } });
const Y = 2, F = Y + 0.72, r = 0.21, frame = { bx: [2.75, 2.45, 2.45, 2.45, 2.75], bz: [2.15, 2.15, 1.75], y: Y };

// ---- hall: open middle, white walls, board windows with a post between their leaves behind ------------------------------------------------------------
const white = { t: 'wall', fill: WHITE, wood: RED, rails: [0.28, 0.76] };
const h = rangeHall(k, { ...frame, H: 3.15, B: 0.42, r, col: RED, beam: DEEP, plateCol: RED, zone: WHITE, foot: 0.3, colN: 8, stone: ROCK },
  { over: 1.75, rise: 3.15, lift: 0.55, split: 0.4, double: true, rafters: 0.66, gable: '#6d3d2e', tiles: 'se', course: 0.5, rearCourse: 1, rows: 2 });
const pal = { seat: DEEP, wing: '#8a5240', arm: RED, block: '#95604b', beam: '#8a5240' };
headRow(k, h, { sides: 's', wings: 1, reach: 0.4, corners: [[1, 1], [-1, 1]], pal }); headRow(k, h, { sides: 'ew', wings: 1, reach: 0.36, fine: false, corners: [[1, -1], [-1, -1]], pal });
const lattice = { t: 'door', kind: 'grid', foot: 0.24, sill: 0.08, top: 0.74, leaf: LEAF, wood: RED, fill: WHITE, paper: '#e3dac2' };
const R = rooms(k, h, frame, F, {
  r, wood: RED, fill: WHITE, aisle: { ...lattice, n: 2, side: 0.62, t: 'window', foot: 0, sill: 0.14, top: 0.72, lit: true }, inner: [{ ...lattice, n: 2, kind: 'none', side: 0.35 }, { ...lattice, n: 2, side: 0.2 }],
  rear: i => ({ w: i === 1 ? 1.5 : 1.35, sill: 0.42, head: 1.95, leaf: LEAF, rail: [0.26, 2.12], n: 2, cols: 2, rows: 1, post: true }), boards: '#8f7f6d', timber: '#6d3b2c', carved: '#7d4a38', beam: [0.42, 0.52], pitch: 0.75,
});
const cell = (F_, i, spec) => { const a = F_.P[i] + 0.17, b = F_.P[i + 1] - 0.17; boardBay(F_.f.at(0, F_.d), a, b, F, h.top - 0.34, { fill: WHITE, wood: RED, leaf: LEAF, rail: [0.26, 2.05], ...spec }); };
const door = { w: 0.95, sill: 0.1, head: 1.9, n: 1, cols: 2, rows: 1 }, window = { w: 1.05, sill: 0.42, head: 1.8, n: 2 };
for (const [s, list] of [['e', [null, door, window]], ['w', [window, door, null]], ['n', [window, null, null, null, window]]]) list.forEach((c, i) => c && cell(h.S[s], i, c));
for (const s of 'ewn') apron(h.S[s], Y, F, { hex: '#c9b596', sill: RED, high: 0.2, holes: s === 'n' ? 0 : 1, proud: 0.04 });
quad(k, -h.X, h.X, Y - 0.1, F - 0.18, h.Z - 1.2, '#2a201a'); // dark space below the front floor, which stands free on its column stones
k.beam([-h.X - 0.25, F - 0.13, h.Z], [h.X + 0.25, F - 0.13, h.Z], 0.24, 0.28, RED, { ends: 'both' });
for (const x of h.S.s.P) tallStone(k, x, h.Z, Y - 0.35, Y + 0.3, { r: 0.32, hex: ROCK });
board(k, '金烏書院', { y: h.top - 0.12, z: h.Z + 0.55, size: 0.42, lean: 0.25, rim: '#4d3a30' }); board(k, '正學堂', { y: h.top - 0.8, z: -h.Z + 0.3, size: 0.42, lean: 0.12, rim: '#4d3a30' });

// ---- boulder terrace with a steep middle flight, second flight at the right end, bank of grass at its foot -------------------------------------------------
const TX = h.X + 2.1, T1 = h.Z + 1.25, back = -6.2, big = { size: 1.05, row: 0.62, hex: ROCK, amt: 0.3 };
terrace(k, -TX, TX, back, T1, Y, { faces: 'sew', ...big, top: '#a99b83', deep: 7 });
const flights = [[0, 2.3], [TX - 1.4, 1.9]].flatMap(([x, w]) => stair(k, { x, z: T1, w, y1: Y, y0: 0, rise: 0.22, tread: 0.34, hex: '#a3937b' }));
for (const [a, b] of [[-TX, -1.3], [1.3, TX - 2.5]]) k.poly([[a, 0, T1 + 2.4], [b, 0, T1 + 2.4], [b, 0.95, T1 + 0.05], [a, 0.95, T1 + 0.05]], k.v('#8f9455', 0.03));

// ---- yard with the two study halls, wall on the bank behind ---------------------------------------------------------------------------------------------
const end = 17.9, SX = 9.7, SZ = 13, half = 3.7;
floor(k, -8.2, 8.2, T1 + 2.35, end, 0.04, '#8f9a58');
const room = { t: 'door', n: 2, kind: 'grid', foot: 0.2, sill: 0.3, top: 0.8, side: 0.5, leaf: LEAF, wood: RED, fill: WHITE, paper: '#e3dac2' };
for (const s of [1, -1]) {
  const f = k.at(s * SX, SZ, -s * Math.PI / 2);
  terrace(f, -half - 0.6, half + 0.6, -2.1, 2.2, 0.45, { faces: 'sew', size: 1.6, row: 0.45, hex: ROCK, top: '#a99b83', deep: 7 });
  sideRange(f, { bx: [2.4, 2.4, 2.4], bz: [2.6], y: 0.45, col: RED, front: [room], wall: white, boards: '#6d3d2e' });
}
stoneFace(k.at(0, back), -TX - 0.8, TX + 0.8, Y - 0.05, Y + 1.25, 0, { ...big, size: 1.2, row: 0.65, deep: 3 });
wall(k, [[-TX - 0.8, back - 0.35, Y + 1.25], [TX + 0.8, back - 0.35, Y + 1.25]], { h: 1.35, seg: 4, body: EARTH, deep: 4 });
wall(k, [[TX + 0.7, back - 0.3, Y + 1.1], [TX + 0.7, T1 - 1.6, Y - 0.2]], { h: 1.5, seg: 4, body: EARTH, deep: 4 });

await publish(k, {
  id: 'gumi-geumo-seowon', name: '구미 금오서원 정학당', en: 'Jeonghakdang Hall, Geumoseowon Confucian Academy, Gumi', gu: '구미', enGu: 'Gumi', ...at, code: '12-0021020000000-37',
  yard: { level: 59.6, outline: [[-13, -2], [13, -2], [13, 16], [-13, 16]], edge: 2, reach: 11 }, // the yard; the ground behind the terrace keeps climbing
  footprint: [[-TX - 1, back - 0.7], [TX + 1.1, back - 0.7], [SX + 2.6, 6], [SX + 2.6, end], [-SX - 2.6, end], [-SX - 2.6, 6]],
  coll: [[-TX, TX, back, T1, Y], ...R.coll, ...flights, [-8.2, 8.2, T1 + 2.35, end, 0.04], ...[1, -1].flatMap(s => [block(s * SX, SZ, 2.15, half + 0.6, 0.45), block(s * SX, SZ, 1.4, 3.7, 2.8)]), [-TX - 0.8, TX + 0.8, back - 0.6, back, Y + 2.6], [TX + 0.45, TX + 0.95, back, T1 - 1.6, 3.6]],
  notes: {
    documented: 'round columns also at the heated rooms, stout timbers and heads without rich carving. The hall in the middle between two heated rooms, windows with a post between the leaves and end bays about a foot wider than the middle ones are described on the Korean heritage wiki of the Academy of Korean Studies (https://dh.aks.ac.kr/~heritage).',
    seen: 'red brown timber and white walls, five bays with an open aisle in front, a hip and gable roof with deep eaves, the floor above tall column stones, board windows behind, bare rafters over two heavy beams, the high terrace of boulders with a steep flight in the middle and another at its right end, an ochre wall with tiles on the bank behind, side buildings in the yard.',
    estimated: 'bay widths and depth (the mapped outline of 15.9 by 7.5 m gives the width and the heading), all heights, side doors, the look of the two study halls (they stand on two mapped outlines), the strokes on the boards.',
    left: 'the front pavilion, the inner gate and the shrine.',
  },
});
