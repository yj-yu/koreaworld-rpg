// Manchwidang in Uiseong, 1584: raised hall of a scholar's house on round posts, open to the east, with heated rooms added on both sides of its north end so that the plan became a T.
// The front (+z) of the model is the north side, which faces the yard and the visitor.
// Run: node scripts/regional-landmarks/heritage/halls3/uiseong-manchwidang.mjs
import { wall } from '../../gangwon/wonju-hanok.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { rangeHall, openRoof } from '../gwana-west/parts-frame.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { bar } from '../halls-chungcheong/parts-doors.mjs';
import { deck, stilts } from '../houses/parts-floor.mjs';
import { oldTree, prop, stones } from '../houses/parts-yard.mjs';
import { board } from './parts-names.mjs';
import { C, EVEN, floor, open, publish, quad } from './parts-site.mjs';

const at = { lat: 36.424225, lon: 128.762101, ry: Math.PI - 0.0135 };
const WOOD = '#6e503c', CLAY = '#dcc49c', FRESH = '#c2965f', LEAF = '#5a4334';
const { k, sea, ground } = await open({ ...at, seed: 1584, wood: 'dark', tint: { timber: WOOD, timberDark: '#48352a', red: '#a07a50', redDark: '#7a5638', green: '#80603f', greenHi: '#d8b27c', ochre: '#d8b27c', soffit: '#c8a878', board: LEAF, plaster: CLAY, stone: '#a3947c', stoneHi: '#b8ab94', tile: '#434a52', tileHi: '#6d757d' } });
const Y = 0.35, F = 1.05, B = 3.025, W2 = 2.85, cx = 0.25, cz = -0.9, zn = cz + 2 * B, zs = cz - 2 * B, xe = cx - W2, xw = cx + W2, R = 1.525, zc = zn - R; // stem: x xe..xw, z zs..zn; rooms round z zc

// ---- roofs that meet: heights of the hall and of the rooms over the plan, each one keeps only what lies above the other -------------------
const prof = (e, r) => s => e + r * (0.62 * s + 0.38 * s * s), HALL = { over: 1.55, north: 1.15, split: 0.44, rise: 2.85, plate: F + 2.55 + 0.36 }, ROOM = { over: 1.15, rise: 1.58, plate: F + 2.6 + 0.2 }, D = W2 + HALL.over, E = R + ROOM.over;
const eaveH = HALL.plate + 0.4 - HALL.over * 0.12, eaveR = ROOM.plate + 0.4 - ROOM.over * 0.12, main = prof(eaveH, HALL.rise), low = prof(eaveR, ROOM.rise);
const foot = zn + HALL.north - HALL.split * D, hallAt = (x, z) => { const side = D - Math.abs(x - cx); return side < 0 || z > foot ? -9 : main(side / D); }; // north of the gable one slope runs on over rooms and hall
const roomAt = (x, z) => { const s = 1 - Math.abs(z - zc) / E; return s < 0 || x < xe - 3.55 - 1.05 || x > xw + 2.4 + 1.05 ? -9 : low(s); };

// ---- hall: four bays by two, floor on posts, boarded shutters to the west, lattice to the south, nothing to the east --------------------------
const sk = k.at(cx, cz, Math.PI / 2), shut = { t: 'plank', n: 2, sill: 0.34, side: 0.72, top: 0.86, leaf: '#4f3d32', fill: CLAY, wood: WOOD }, clay = { t: 'wall', fill: CLAY, wood: WOOD, rails: [0.34], posts: 1 }, latt = { t: 'door', n: 2, kind: 'straight', side: 0.42, foot: 0, sill: 0.42, top: 0.86, leaf: LEAF, paper: '#d6cbb0', wood: WOOD, fill: CLAY };
const h = rangeHall(sk, { bx: Array(4).fill(B), bz: [W2, W2], y: F, H: 2.55, B: 0.36, r: 0.17, col: WOOD, beam: '#7a5b42', plateCol: '#80603f', zone: CLAY, stone: null, foot: 0, colN: 9, inner: [[1, 1]], fill: { s: [null, shut, shut, clay], e: [latt, { ...latt, lit: true }] } },
  { out: [HALL.north, HALL.over], over: HALL.over, rise: HALL.rise, split: HALL.split, lift: 0.42, tiles: 'snew', tileHex: '#cfcbc0', course: 0.44, rows: 3, rafters: 0.5, gable: '#d9ccb2', clip: (x, y, z) => (cz - x < foot + 0.02 || y > main(1) - 0.2) && y > roomAt(cx + z, cz - x) - 0.08 });
const pal = { seat: '#7a5b42', wing: '#80603f', arm: '#866547', block: '#94724f', beam: '#75553d' };
headRow(sk, h, { pal, sides: 'sen', wings: 1, reach: 0.32, corners: [[1, 1], [1, -1]] });
openRoof(sk, h, { x0: h.inner[0] + 0.1, x1: h.inner[1], frames: [-B, 0, B], wood: FRESH, carved: '#8a6547', plaster: '#e0cba4' });
{ const y = h.plate + 0.3, a = foot - 1.1; k.poly([[xe, y, a], [xw, y, a], [xw, y, zn], [xe, y, zn]], '#a98558'); for (let i = 0; i < 12; i++) { const x = xe + 0.24 + i * (2 * W2 - 0.48) / 11; k.box(x - 0.07, x + 0.07, y - 0.1, y, a, zn, FRESH, { skip: 'tns' }); } } // rafters under the low slope north of the gable
for (const x of [-B, 0, B]) sk.beam([x, h.top - 0.02, -W2], [x, h.top - 0.02, W2], 0.3, 0.38, '#7d5a42', { ends: '' });

// posts below the floor, low field stone wall between them under the west side, floor boards
const under = [0, 1, 2, 3, 4].flatMap(i => [xe, cx, xw].map(x => [x, zs + B * i])).filter(([x, z]) => x !== cx || z < zn - 0.1); stilts(k, under, F, EVEN, { r: 0.18, stone: '#a99c86', high: 0.2 });
deck(k, [xe - 0.12, xw + 0.12], [zs - 0.12, zn + 0.12], F, { hex: '#8c6f55', gap: 0.5, t: 0.2 });
{ // the board of the hall hangs on the beam between the inner bay and the hall and is read from the south
  const f = k.at(cx, zn - B, Math.PI); board(f, '晩翠堂', { y: h.top + 0.02, z: 0.2, size: 0.42, lean: 0.16, ground: '#1f2430', ink: '#ece7d8', rim: '#2c2622', edge: 0.06, weight: 0.12 });
}
// north gable: rows of tile edges in the plaster, narrower towards the ridge
{ const z = foot - 0.43, g = k.at(cx, z), y0 = main(HALL.split) + 0.1, y1 = main(1) - 0.75; for (let i = 0; i < 9; i++) { const y = y0 + (y1 - y0) * i / 9; let w = D * (1 - HALL.split); while (w > 0.2 && main(1 - w / D) - 0.34 < y) w -= 0.05; for (let j = -4; j < 4; j++) bar(g, w * 0.92 * j / 4 + 0.03, y, w * 0.92 * (j + 1) / 4 - 0.03, y + 0.01, 0.055, 0.03 + (i % 2) * 0.002, i % 3 ? '#8d8a80' : '#74736d'); } }

// ---- rooms: two bays to the east, one to the west, gable roofs that run into the hall -----------------------------------------------------------
const closed = { t: 'wall', fill: CLAY, wood: WOOD, rails: [0.42, 0.72], posts: 0 }, slim = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.36, side: 0.5, top: 0.8, leaf: LEAF, paper: '#d6cbb0', wood: WOOD, fill: CLAY }, inner = { t: 'door', n: 2, kind: 'straight', side: 0.55, foot: 0.24, top: 0.78, leaf: LEAF, paper: '#ddd2b6', wood: WOOD, fill: CLAY };
for (const [bays, s] of [[[1.775, 1.775], -1], [[2.4], 1]]) {
  const L = bays.reduce((a, b) => a + b), x = s < 0 ? xe - L / 2 : xw + L / 2, f = k.at(x, zc), joint = W2 + 0.45;
  const w = rangeHall(f, { bx: bays, bz: [2 * R], y: F, H: 2.6, B: 0.2, r: 0.14, square: true, col: WOOD, beam: '#7a5b42', plateCol: '#80603f', zone: CLAY, stone: null, foot: 0, skipCol: i => i === (s < 0 ? bays.length : 0), fill: { s: bays.map((_, i) => ({ ...closed, posts: s < 0 && i === 0 ? 1 : s > 0 ? 1 : 0 })), n: bays.map((_, i) => ({ ...slim, lit: s < 0 && i === 0 })), [s < 0 ? 'w' : 'e']: [{ ...slim, side: 1, sill: 0.4 }] } },
    { ends: s < 0 ? ['gable', 'joint'] : ['joint', 'gable'], out: s < 0 ? [1.05, joint] : [joint, 1.05], over: ROOM.over, rise: ROOM.rise, lift: 0.28, tiles: 'sn', tileHex: '#cfcbc0', course: 0.44, rows: 2, rafters: 0.5, gable: CLAY, clip: (u, y, v) => y > hallAt(x + u, zc + v) - 0.08 });
  terrace(k, x - L / 2 - 0.15, x + L / 2 + 0.15, zc - R - 0.1, zc + R + 0.1, F - 0.06, { faces: 'sewn', size: 0.5, row: 0.24, hex: '#a8967a', top: CLAY, deep: 4 }); // heated floors stand on solid ground
  panel(k.at(s < 0 ? xe : xw, zc, -s * Math.PI / 2), -R + 0.15, R - 0.15, F, h.top - 0.2, { ...inner, lit: s < 0 }); // doors towards the floor between the rooms
  const g = k.at(x, zc - R - 0.1, Math.PI); deck(g, [-L / 2, L / 2], [0, 0.62], F - 0.1, { hex: '#8c6f55', gap: 0.5, t: 0.12 }); for (const u of [-L / 2 + 0.12, L / 2 - 0.12]) g.box(u - 0.06, u + 0.06, 0, F - 0.2, 0.46, 0.58, WOOD, { skip: 'tb' });
  g.box(-0.34, 0.34, 0, 0.62, 0, 0.06, '#8a7a64', { skip: 'nb' }); quad(g, -0.2, 0.2, 0.05, 0.45, 0.07, '#191411'); // fire hole under the narrow porch
  if (s < 0) { const o = k.at(x - 0.6, zc + R + 0.55); o.box(-0.22, 0.22, 0, 1.25, -0.2, 0.2, '#b59a72', { amt: 0.1 }); o.box(-0.3, 0.3, 1.25, 1.36, -0.28, 0.28, C.tile, { skip: '' }); } // chimney
}

{ // tile courses up to the foot of the gable, where the clipped roofs of the rooms end in teeth, and over their joint on the middle line
  const eave = zn + ROOM.over, y = z => low(1 - Math.abs(z - zc) / E) + 0.006, n = 12, w = (2 * W2 - 0.3) / n;
  for (let i = 0; i < n; i++) { const a = cx - W2 + 0.15 + w * i, b = a + w, t = k.v('#565e66', 0.1), d = t.map(v => v * 0.6), Z = Math.abs(i - n / 2 + 0.5) < 1 ? [eave, foot + 0.7, foot - 0.42] : [foot + 1.2, foot + 0.4, foot - 0.42]; Z.slice(1).forEach((z1, j) => k.poly([[a, y(Z[j]), Z[j]], [b, y(Z[j]), Z[j]], [b, y(z1), z1], [a, y(z1), z1]], [d, t, t, d])); }
}
// ---- edge of field stone along the yard, stepping stones, props at the south corners, garden wall, pine --------------------------------------------
terrace(k, -7.1, 5.6, zc - R - 0.02, zn + 0.85, Y, { faces: 'sew', size: 0.8, row: 0.32, hex: '#a8987f', top: '#b9a680', deep: 4 });
stoneFace(k.at(xw - 0.02, cz, Math.PI / 2), -zc + R + cz + 0.1, -zs + cz, 0, F - 0.24, -0.1, { size: 0.55, row: 0.27, hex: '#a8987f', deep: 3 });
for (const [x, w] of [[-1.35, 0.75], [1.2, 1.1]]) k.box(cx + x - w / 2, cx + x + w / 2, Y - 0.2, Y + 0.33, zn + 0.18, zn + 0.6, '#b3a68f', { amt: 0.1 });
k.box(cx - 0.1, cx + 1.5, -0.4, 0.18, zn + 0.9, zn + 1.35, '#ab9d86', { amt: 0.1 });
for (const s of [-1, 1]) prop(k, [cx + s * (D - 0.55), zs - HALL.over + 0.55], [cx + s * (D - 0.7), eaveH + 0.1, zs - HALL.over + 0.7], 0, { hex: WOOD });
wall(k, [[3.4, -11.2, 0], [-9.2, -11.2, 0]], { h: 1.75, seg: 2.4, body: '#c79f66' }); wall(k, [[-9.2, -11.2, 0], [-9.2, -0.5, 0]], { h: 1.75, seg: 2.4, body: '#c79f66' });
stones(k, [[-7.1, zn + 1, 0], [5.6, zn + 1, 0]], { size: 0.6, h: 0.16, hex: '#a3947c' });
oldTree(k, -7, -8.8, 0, { h: 6, r: 1.7, girth: 0.2, seed: 7, bark: '#7a5a44', shadeHex: '#26401f', midHex: '#3f6130', sunHex: '#5d7f40' });

const room = (a, b) => [a, b, zc - R, zc + R, h.top];
await publish(k, {
  id: 'uiseong-manchwidang', name: '의성 만취당', en: 'Manchwidang House, Uiseong', gu: '의성', enGu: 'Uiseong', ...at, code: '12-0018250000000-37', level: sea + ground(0, 1),
  footprint: [[-9.6, -11.6], [3.7, -11.6], [xw + 1.6, zs - 1.6], [xw + 1.6, zc - R - 1], [6.4, zc - R - 1], [6.4, zn + 1.5], [-9.6, zn + 1.5]],
  coll: [[-7.1, 5.6, zc - R - 0.02, zn + 0.85, Y], [xe - 0.12, xw + 0.12, zs - 0.12, zn + 0.12, F], room(xe - 3.55, xe), room(xw, xw + 2.4), [xw - 0.12, xw + 0.12, zs, zc - R, h.top], [xe, xw, zs - 0.12, zs + 0.12, h.top], ...[1, 2].map(i => [xe - 0.17, xe + 0.17, zs + B * i - 0.17, zs + B * i + 0.17, h.top]), [cx - 0.17, cx + 0.17, zn - 0.17, zn + 0.17, h.top], [cx - 0.17, cx + 0.17, zn - B - 0.17, zn - B + 0.17, h.top], [xe - 3.55, xe, zc - R - 0.72, zc - R, F - 0.1], [xw, xw + 2.4, zc - R - 0.72, zc - R, F - 0.1],
    [cx - 1.73, cx - 0.98, zn + 0.12, zn + 0.6, Y + 0.33], [cx + 0.65, cx + 1.75, zn + 0.12, zn + 0.6, Y + 0.33], [cx - 0.1, cx + 1.5, zn + 0.9, zn + 1.35, 0.18], [-9.2, 3.4, -11.45, -10.95, 1.75], [-9.45, -8.95, -11.2, -0.5, 1.75]],
  notes: {
    documented: 'hall of 1582 to 1584 on round posts below and above the floor, two bays of rooms added to the east in 1727 and one to the west in 1764, which made the plan a T, short strong brackets on the columns, double eaves, 93 square metres. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0043273) adds hip and gable roof over the hall and gable roofs over the rooms, open east side, board doors to the west, four lattice leaves to the south, no doors to the north, narrow porch and fire holes on the south side of the rooms, props under the corners, mortar at the eave tiles, walled yard, name board on the beam.',
    seen: 'north side with the wide gable over a floor of two open bays, warm plaster between brown posts, rows of tiles set in the gable, new pale rafters, row of field stones along the yard, earth wall with a stone foot, pine.',
    estimated: 'widths of single bays, heights, windows of the rooms, chimney. Place, heading and the T of 13.8 by 14.8 m follow the mapped outline. The ground is levelled: the fall towards the south is drawn as a low edge on the north side.',
    left: 'the verse boards inside, the wall and side gate to the west (a mapped lane touches the eaves there), the main house to the east.',
  },
});
