// Okdong Academy in Sangju: gate pavilion (Cheongwollu), lecture hall (Onhwidang) and shrine (Gyeongdeoksa) on one line, without dormitories.
// The order comes from the record and from the site plan among its pictures. Of the three nothing is mapped; two service buildings beside them are, and the
// plan shows one of these to the right of the axis: from it and from the road in front follow the place and the heading (to the east-north-east, hill behind).
import { deck } from '../houses/parts-floor.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { column } from '../halls-south/parts-hall.mjs';
import { panel, plankDoor } from '../halls-south/parts-doors.mjs';
import { apron, tallStone, vent } from '../gwana-west/parts-base.mjs';
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { gyeja } from '../pavilions/parts-railing.mjs';
import { block, floor, posts, publish, quad, slab, stair, start } from './parts-site.mjs';
import { beamEnds, gabled } from './parts-hall.mjs';
import { gate3 } from './parts-gate.mjs';
import { rooms } from './parts-rooms.mjs';
import { boardBay } from './parts-doors.mjs';
import { board } from './parts-names.mjs';
import { shift, yard } from './parts-yard.mjs';

const at = { lat: 36.290026, lon: 127.941541, ry: 2.172 };
const WOOD = '#776655', DARK = '#574a3e', GREY = '#8b7e70', WHITE = '#e6e0d0', EARTH = '#c49d63', ROCK = '#8f8778', RED = '#7d3a2c', GREEN = '#4c7a64';
const { k } = start({ ...at, seed: 532, wood: 'dark', tint: { timber: WOOD, red: '#6f5d4c', redDark: '#4b3d32', soffit: '#a39378', board: '#776a5c', plaster: WHITE, stoneHi: '#b0a898', greenHi: '#9a8872' } });
const X = 8.9, ZG = 17, ZL = 1.2, ZI = -11.2, ZS = -21.6, back = -28, r = 0.17, light = { rows: 2, rafters: 0.95, course: 0.64, rearCourse: 1.4 };

// ---- gate pavilion: doors and two hearth rooms of rubble below, a floor with a curved railing above -----------------------------------------------------
const g = k.at(0, ZG), F = 2.55, bx = [2.05, 2, 2.05, 2, 2.05], gz = 1.75;
const G = rangeHall(g, { bx, bz: [2 * gz], y: F, H: 2.35, B: 0.24, r, col: WOOD, beam: GREY, zone: WHITE, stone: null, foot: 0.02 }, { over: 1.3, rise: 2.25, lift: 0.46, split: 0.42, gable: '#776a5c', tiles: 's', ...light });
beamEnds(G, { sides: 's', hex: GREY });
deck(g, [-G.X - 0.42, G.X + 0.42], [-gz - 0.42, gz + 0.42], F, { hex: '#85786a', along: 'z', gap: 0.9, t: 0.16 });
gyeja(g, [[-G.X - 0.4, -gz + 0.6], [-G.X - 0.4, gz + 0.4], [G.X + 0.4, gz + 0.4], [G.X + 0.4, -gz + 0.6]], F, { gap: 2.6, c: '#8a7d6f', h: 0.42 });
const small = { fill: WHITE, wood: WOOD, leaf: '#7f7263', w: 0.95, sill: 0.42, head: 1.55, n: 2 };
G.S.s.P.slice(1).forEach((b, i) => {
  const a = G.S.s.P[i], end = i % 4 === 0, m = (a + b) / 2;
  if (end) { boardBay(g.at(0, gz), a + r, b - r, F, G.top - 0.32, small); panel(g.at((i ? a : b), 0, i ? -Math.PI / 2 : Math.PI / 2), -gz + r, gz - r, F, G.top - 0.1, { t: 'door', n: 2, kind: 'none', foot: 0.3, sill: 0.08, top: 0.76, side: 0.7, leaf: DARK, wood: WOOD, fill: WHITE }); }
  if (end) { stoneFace(g.at(0, gz + 0.06), a, b, 0.05, F - 0.5, 0, { size: 0.7, row: 0.5, hex: ROCK, deep: 1 }); g.box(m - 0.36, m + 0.36, 1.05, 1.62, gz, gz + 0.13, '#5b4a3c', { skip: 'n' }); quad(g, m - 0.26, m + 0.26, 1.13, 1.54, gz + 0.135, '#17120f'); return; }
  const f = g.at(0, 0.1), p = a + r + 0.02, q = b - r - 0.02, open = i === 3;
  f.box(a, b, F - 0.6, F - 0.42, -0.06, 0.08, WOOD, { skip: 'ewn' }); for (const x of [p, q]) f.box(x - 0.08, x + 0.08, 0, F - 0.55, -0.06, 0.1, WOOD, { skip: 'tb' });
  if (open) f.at(p + 0.08, 0, 1.3).box(0, q - p - 0.16, 0.12, F - 0.62, -0.03, 0.03, '#77695a', { skip: '' });
  else for (const [e, s] of [[f, 1], [f.at(0, -0.04, Math.PI), -1]]) { const [u, v] = s > 0 ? [p, q] : [-q, -p]; quad(e, u, v, 0.05, F - 0.6, 0, '#2a231d'); plankDoor(e, u + 0.08, v - 0.08, 0.1, F - 0.62, { n: 2, wood: '#7d6f60', z: 0.02, rails: [0.12, 0.88] }); }
});
for (const s of [1, -1]) { // closed ends below and above
  const e = g.at(s * (G.X + 0.06), 0, s * Math.PI / 2); stoneFace(e, -gz, gz, 0.05, F - 0.5, 0, { size: 1.8, row: 0.7, hex: ROCK, deep: 1 }); boardBay(g.at(s * G.X, 0, s * Math.PI / 2), -gz + r, gz - r, F, G.top - 0.32, small);
  for (const x of [G.X - 2.05]) { const w = g.at(s * x, 0, -s * Math.PI / 2); quad(w, -gz, gz, 0, F - 0.2, 0, '#8d806c'); }
  const [a, b] = s > 0 ? [-G.X, -G.X + 2.05] : [G.X - 2.05, G.X], n = g.at(0, -gz, Math.PI); boardBay(n, a + r, b - r, F, G.top - 0.32, small); quad(n, a, b, 0, F - 0.4, 0, '#9a8c72');
}
for (const x of G.S.s.P) for (const z of [gz, -gz]) column(g, x, z, -0.02, F - 0.14, { r: 0.2, c: '#7d6e5f', foot: 0.24, stone: z > 0 ? '#a59d8e' : null, n: 6 });
for (const z of [gz, -gz]) g.beam([-G.X - 0.2, F - 0.3, z], [G.X + 0.2, F - 0.3, z], 0.18, 0.28, GREY, { ends: 'both' });
g.poly([[-G.X, G.top, -gz], [G.X, G.top, -gz], [G.X, G.top, gz], [-G.X, G.top, gz]], '#8f8672'); // flat ceiling, the roof frame is not modelled here
board(g, '懷寶門', { y: G.top - 0.16, z: gz + 0.62, size: 0.42, lean: 0.3, ground: '#ddd3bd', ink: '#2b2622', rim: '#6b5c4d' }); board(g, '淸越樓', { y: G.top - 0.78, z: gz + 0.22, size: 0.36, lean: 0.12, rim: '#6b5c4d' });

// ---- lecture hall: open middle, white rooms cut into fields by thin timbers ------------------------------------------------------------------------------
const l = k.at(0, ZL), Y = 0.75, FL = Y + 0.6, frame = { bx: [2.5, 2.35, 2.45, 2.35, 2.5], bz: [2.2, 2.2, 1.3], y: Y };
const field = { t: 'wall', fill: WHITE, wood: WOOD, rails: [0.25, 0.65], posts: 1 };
const L = rangeHall(l, { ...frame, H: 3.05, B: 0.34, r: 0.2, col: WOOD, beam: GREY, zone: WHITE, foot: 0.02, colN: 6, stone: null, fill: { e: [null, field, field], w: [field, field, null], n: [field, null, null, null, field] } },
  { over: 1.4, rise: 2.95, lift: 0.5, split: 0.42, gable: '#776a5c', tiles: 's', ...light });
beamEnds(L, { sides: 's', hex: GREY });
const R = rooms(l, L, frame, FL, {
  r: 0.2, wood: WOOD, fill: WHITE, aisle: { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.2, top: 0.68, side: 0.62, leaf: DARK, wood: WOOD, fill: WHITE, lit: true }, inner: [{ t: 'door', n: 2, kind: 'none', foot: 0.24, sill: 0.08, top: 0.78, side: 0.3, leaf: DARK, wood: WOOD, fill: WHITE }],
  rear: () => ({ w: 1.5, sill: 0.1, head: 2, leaf: '#76685a', cols: 1, rows: 1 }), boards: '#8d8070', timber: '#6d5d4e', frames: [], pitch: 1,
});
for (const x of [-1.225, 1.225]) { l.beam([x, L.top + 0.1, -L.Z], [x, L.top + 0.1, L.Z], 0.36, 0.42, '#6d5d4e', { ends: '' }); l.beam([x, L.top + 1.2, -1.3], [x, L.top + 1.2, 1.3], 0.22, 0.26, '#6d5d4e', { ends: 'both' }); }
for (const s of 'ewn') apron(L.S[s], Y, FL - 0.1, { hex: '#a99d88', holes: 0, proud: 0.03 });
quad(l, -L.X, L.X, Y, FL - 0.18, L.Z - 1, '#2b231c'); for (const x of L.S.s.P) tallStone(l, x, L.Z, Y - 0.05, Y + 0.28, { r: 0.3, hex: '#a59d8e', n: 5 });
for (const s of [1, -1]) { const a = s * L.X, b = s * R.x1; gyeja(l, [[Math.min(a, b) + 0.2, L.Z + 0.05], [Math.max(a, b) - 0.2, L.Z + 0.05]], FL, { gap: 1.2, c: '#8a7d6f', h: 0.4 }); vent(l, s * 4.7, Y + 0.3, L.Z - 0.97, 0.16); }
board(l, '玉洞書院', { y: L.top - 0.1, z: L.Z + 0.5, size: 0.38, lean: 0.24, rim: '#5f5042' });
const T1 = L.Z + 1.5; terrace(l, -L.X - 1.05, L.X + 1.05, -L.Z - 0.9, T1, Y, { faces: 'sew', size: 1.1, row: 0.37, hex: ROCK, amt: 0.26, top: '#b3a78f', deep: 2 });
const entry = stair(k, { x: 0, z: ZL + T1, w: 1.7, y1: Y, y0: 0, rise: 0.25, tread: 0.34, hex: '#a29a8a' });
for (const s of [-1, 1]) quad(l, s * 4.6 - 0.28, s * 4.6 + 0.28, 0.08, 0.6, T1 + 0.012, '#1b1613');

// ---- shrine court one step up: inner gate, small gabled shrine behind an open aisle, painted --------------------------------------------------------------
const YS = 1.35, s = k.at(0, ZS), FS = YS + 0.6, edge = ZI + 1.1;
const door = { t: 'plank', n: 2, sill: 0.1, top: 0.84, side: 0.35, leaf: '#7d3a2c', wood: RED, fill: '#dcd3bd', over: '#dcd3bd' }, plain = { t: 'wall', fill: '#d9cbaa', wood: RED, rails: [0.45] };
const S = gabled(s, { bx: [2.35, 2.5, 2.35], bz: [2.7, 1.3], y: FS, H: 2.75, B: 0.3, r: 0.18, col: RED, beam: GREEN, zone: '#cbbd98', foot: 0.02, colN: 6, stone: null, inner: [[1, 1], [2, 1]], fill: { n: [plain], e: [null, plain], w: [plain, null] } }, { out: 1, over: 1.2, rise: 2.2, lift: 0.25, boards: '#7a3b2e', drop: () => 0.35, ...light, tiles: '', lod: 2 });
beamEnds(S, { sides: 's', hex: '#5f907a' }); for (const x of S.S.s.P) tallStone(s, x, S.Z, FS - 0.05, FS + 0.2, { r: 0.26, hex: '#a59d8e', n: 6 }); S.S.s.P.slice(1).forEach((x, i) => panel(s.at(0, S.Z - 1.3), S.S.s.P[i] + 0.15, x - 0.15, FS, S.top - 0.1, door));
terrace(s, -S.X - 1.2, S.X + 1.2, -S.Z - 0.8, S.Z + 1, FS, { bottom: YS, faces: 'sew', size: 1.8, row: 0.3, hex: ROCK, top: '#b3a78f', deep: 0 });
const inner = gate3(k.at(0, ZI, 0, YS), { w: 1.9, s: 1.5, D: 1.7, H: 2.05, wood: RED, beam: GREEN, leaf: '#6f3427', over: 0.7, out: 0.55, rise: 1, course: 0.6, rafters: 0.8, lod: 2, open: [1], rearDoors: false, rails: [], gable: '#7a3b2e', wall: '#d9cbaa', lift: 0.15 });
const rise = [...stair(k, { x: 0, z: edge, w: 3.2, y1: YS, y0: 0, rise: 0.27, tread: 0.32, hex: '#a29a8a' }), ...[-1.9, 1.9].flatMap(x => stair(k, { x, z: ZS + S.Z + 1, w: 1.1, y1: FS, y0: YS, rise: 0.2, tread: 0.28, hex: '#a29a8a', deep: 0.2 }))];
const upper = yard(k, { x0: -X, x1: X, z0: back, z1: edge, y: YS, hex: ROCK, top: '#99925f', body: EARTH, h: 1.55, gaps: { s: [[-2.75, 2.75]] }, deep: 5, seg: 13 });

// ---- lower court: lawn and tiled earth walls that end at the gate pavilion ---------------------------------------------------------------------------------
const zw = ZG + gz - 0.3, lower = yard(k, { x0: -X, x1: X, z0: edge, z1: zw, y: 0, walls: 'sew', body: EARTH, h: 1.75, seg: 13, gaps: { s: [[-G.X - 0.05, G.X + 0.05]] } });
floor(k, -X + 0.5, X - 0.5, ZL + T1 + 0.02, ZG - gz - 0.6, 0.04, '#a39a63'); floor(k, -G.X, G.X, ZG - gz - 0.6, ZG + 2.6, 0.05, '#b3a78f');

await publish(k, {
  id: 'sangju-okdong-seowon', name: '상주 옥동서원', en: 'Okdongseowon Confucian Academy, Sangju', gu: '상주', enGu: 'Sangju', ...at, code: '13-0005320000000-37', level: 234.4, reach: 12,
  footprint: [[-X - 0.4, back - 0.4], [X + 0.4, back - 0.4], [X + 0.4, zw + 0.5], [6.5, zw + 0.5], [6.5, ZG + 3.2], [-6.5, ZG + 3.2], [-6.5, zw + 0.5], [-X - 0.4, zw + 0.5]],
  coll: [...upper, ...lower, ...rise, ...entry, [-L.X - 1.05, L.X + 1.05, ZL - L.Z - 0.9, ZL + T1, Y], ...shift(R.coll, 0, ZL), ...shift(inner.coll, 0, ZI, YS),
    [-S.X - 1.2, S.X + 1.2, ZS - S.Z - 0.8, ZS + S.Z + 1, FS], [-S.X, S.X, ZS - S.Z, ZS + S.Z - 1.3, S.top], ...posts(S.S.s.P.map(x => [x, ZS + S.Z]), S.top, 0.2),
    slab([-G.X - 0.4, G.X + 0.4], [ZG - gz - 0.4, ZG + gz + 0.4], F, 0.44), ...[1, -1].map(q => block(q * (G.X - 1.025), ZG, 1.03, gz, G.top)), block(-1.02, ZG + 0.1, 2.03, 0.1, F), ...posts([-1, 1].flatMap(q => [gz, -gz].map(z => [q * 1.025, ZG + z])), F, 0.2),
    [-X + 0.5, X - 0.5, ZL + T1 + 0.02, ZG - gz - 0.6, 0.04], [-G.X, G.X, ZG - gz - 0.6, ZG + 2.6, 0.05]],
  notes: {
    documented: 'gate pavilion, lecture hall and shrine on one straight line, no dormitories on either side.',
    seen: 'the pavilion of five bays with three doors between two rubble rooms with hearth openings below and a railed floor above, the lecture hall of five bays with an open middle and white end rooms behind short railings on a rubble terrace, hip and gable roofs on both, tiled earth walls on rubble, three name boards; from the site plan the inner gate and the shrine court behind a cross wall, and the proportions of the whole.',
    estimated: 'the place and heading (nothing on the axis is mapped; they follow from a mapped service building that the plan shows on the right, the road in front and the hill behind), all sizes, the look of shrine and inner gate, of which the pictures show only the roof or the plan, rear sides, how the upper floor is reached, the strokes on the boards.',
    left: 'the board inside the lecture hall, the service buildings outside the walls, which are mapped, and the notice boards.',
  },
});
