// Office of Daeheung in Yesan: the magistrate's hall of 6 by 2 bays with porch floors, and the gate Imseongamun, whose middle bay rises over two
// lower ranges. Nothing is mapped at the official point: the heading follows the houses beside it, the front looks down to the reservoir road.
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { tallStone } from '../gwana-west/parts-base.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { balustrade } from '../halls-south/parts-hall.mjs';
import { path, steps, stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { cap } from '../houses/parts-garden-wall.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { nameBoard } from './parts-names.mjs';
import { flight, floor, posts, publish, quad, start } from './parts-site.mjs';

const at = { lat: 36.606395, lon: 126.788549, ry: 0.3 };
const RED = '#6a2a25', DARK = '#4d211d', OCHRE = '#d8bd7f', WHITE = '#eceae3';
const { k } = start({ ...at, seed: 174, wood: 'painted', tint: { timber: RED, red: '#74342c', redDark: '#431b18', green: '#5d2722', greenHi: '#e8e0cc', soffit: '#a8876a', stoneHi: '#c4beb0', board: '#5d2822', tile: '#383f3c', tileHi: '#626b63' } });

// ==== hall: 14.4 by 4.8 m, eaves 3.3 m above the ground ==================================================================================
const Y = 0.45, B = 2.4, X = 3 * B, Z = 2.4, zi = Z - 1.2, F = Y + 0.5, over = 1.35, m = k.at(0, -5);
const h = rangeHall(m, { bx: Array(6).fill(B), bz: [2.4, 2.4], y: Y, H: 2.6, B: 0.24, r: 0.16, col: RED, beam: '#62302a', plateCol: '#55241f', zone: '#c7a978', foot: 0.05, stone: null, colN: 7, inner: [[5, 1]] },
  { over, rise: 2.45, lift: 0.48, split: 0.42, gable: '#6d3a30', tiles: 'sew', tileHex: '#d6d5cc', course: 0.38, rafters: 0.42 });
for (const x of h.S.s.P) for (const z of [Z, -Z]) tallStone(m, x, z, Y - 0.1, Y + 0.22, { r: 0.2, hex: '#bdb5a5', n: 7 });
deck(m, [-X, X], [-Z + 0.05, Z + 0.05], F, { hex: '#6d3a2e', along: 'z', gap: 0.4, edges: 'se', under: false });
hollow(m.at(0, Z), -X, X, Y, F - 0.13, -0.25); hollow(m.at(X, 0, Math.PI / 2), -Z, Z, Y, F - 0.13, -0.25);

const up = h.top - 0.2, room = m.at(0, zi), wood = { wood: RED, leaf: DARK, fill: OCHRE, paper: '#8d8168' }, clay = { t: 'wall', fill: OCHRE, wood: RED, rails: [], posts: 0 };
const door = (n, side, more) => ({ t: 'door', n, kind: 'grid', foot: 0.26, sill: 0.1, side, top: 0.84, ...wood, ...more });
[{ t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.3, side: 0.55, top: 0.8, ...wood }, door(2, 0.5), door(4, 0.08), door(4, 0.08, { lit: true, paper: '#d8c89c' }), door(2, 0.55)].forEach((spec, i) => { const a = -X + B * i; panel(room, a + 0.1, a + B - 0.1, F, up, spec); m.cyl(a + B, zi, F, h.plate, 0.12, 0.11, 7, RED); });
m.cyl(-X, zi, Y, h.plate, 0.12, 0.11, 7, RED);
const xo = X - B, end = m.at(xo, 0, Math.PI / 2); panel(end, -zi + 0.1, 0.1, F, up, clay); panel(end, 0.1, Z - 0.1, F, up, door(2, 0.5)); // room wall towards the open floor
const west = h.S.w.f.at(0, X - 0.02), back = h.S.n.f.at(0, Z - 0.02);
panel(west, -Z + 0.14, -0.14, Y, h.top - 0.32, { ...clay, rails: [0.3] }); panel(west, 0.14, zi - 0.1, Y, h.top - 0.32, { ...clay, rails: [0.3] });
for (let i = 1; i < 6; i++) panel(back, -X + B * i + 0.14, -X + B * (i + 1) - 0.14, Y, h.top - 0.32, i % 2 ? { ...clay, rails: [0.3], posts: 1 } : { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.42, side: 0.6, top: 0.78, ...wood });
const rail = { h: 0.42, low: 0.16, c: '#8a3f31', board: '#7a3a2e', gap: 0.6 };
balustrade(m, [xo + 0.15, Z], [X - 0.15, Z], F, rail); balustrade(m, [X, Z - 0.15], [X, -Z + 0.15], F, rail); balustrade(m, [X - 0.15, -Z], [xo + 0.15, -Z], F, rail); balustrade(m, [-X + 0.15, Z], [-X + B - 0.15, Z], F, rail);

const EX = X + 1, EZ = Z + 1;
terrace(m, -EX, EX, -EZ, EZ, Y, { faces: 'sew', size: 1.1, row: 0.23, dressed: true, hex: '#b3ab9b', top: '#c3b596', amt: 0.13 });
steps(m.at(-B * 1.5, EZ), 4.6, Y, 0, { cheek: '', rise: 0.15, tread: 0.36, hex: '#bab2a2' });
for (const [x, r, s] of [[2.6, 0.95, 3], [4.2, 1.05, 4], [5.8, 0.8, 5]]) bush(m, x, EZ + 1.3, 0, r, { h: r * 0.62, seed: s, shadeHex: '#5b4a2c', midHex: '#86643a', sunHex: '#a9834c' });
for (const [x, r, s] of [[-7.6, 0.9, 6], [-6.4, 0.7, 7]]) bush(m, x, EZ + 0.9, 0, r, { h: r * 0.7, seed: s });

// ==== gate: a tall bay with its own hipped roof between ranges of two bays ==================================================================
const zg = 11.4, g = k.at(0, zg), C2 = 1.4, W = 2.05, GD = 1.25, low = { y: 0.1, bz: [2 * GD], r: 0.13, col: RED, beam: '#62302a', plateCol: '#55241f', zone: WHITE, foot: 0.06, colN: 6, square: true };
const mid = rangeHall(g, { ...low, bx: [2 * C2], H: 3.2, B: 0.3 }, { over: 0.95, out: [0.85, 0.85], rise: 1.45, lift: 0.36, split: 0.48, rows: 2, gable: '#6d3a30', tiles: 'sn', tileHex: '#d6d5cc', rafters: 0.42, course: 0.36, rearCourse: 0.6 });
const white = { t: 'wall', fill: WHITE, wood: RED, rails: [], posts: 0 };
for (const s of [-1, 1]) {
  const f = g.at(s * (C2 + W), 0), outer = s > 0 ? 'e' : 'w', wing = rangeHall(f, { ...low, bx: [W, W], H: 2.35, B: 0.16, skipCol: i => i === (s > 0 ? 0 : 2), fill: { s: [white, white], n: [white, white], [outer]: [white] } },
    { ends: s > 0 ? ['joint', 'hip'] : ['hip', 'joint'], out: s > 0 ? [0.08, 0.8] : [0.8, 0.08], over: 0.8, rise: 1.25, lift: 0.34, split: 0.46, rows: 2, gable: '#6d3a30', tiles: 's' + outer, tileHex: '#d6d5cc', rafters: 0.46, course: 0.36, rearCourse: 0.6 });
  for (const n of ['s', 'n', outer]) { const S = wing.S[n]; S.P.slice(1).forEach((x, i) => quad(S.f, S.P[i] + 0.12, x - 0.12, -0.3, 0.5, S.d + 0.02, '#8296a3')); } // grey blue foot
  const cheek = g.at(s * C2, 0, -s * Math.PI / 2); quad(cheek, -GD, GD, 0.1, 2.9, 0.02, WHITE); quad(g.at(s * C2, 0, s * Math.PI / 2), -GD, GD, 2.2, mid.plate, 0.02, WHITE); quad(cheek, -GD, GD, 2.9, mid.plate, 0.02, '#cfcac0');
  const jamb = s * (C2 - 0.3); g.box(jamb - 0.09, jamb + 0.09, 0.08, 2.55, -0.09, 0.09, RED, { skip: 'tb' }); quad(g, Math.min(jamb, s * C2), Math.max(jamb, s * C2), 0.1, 2.55, 0.03, '#7d3a31');
  const leaf = g.at(s * (C2 - 0.4), -0.05, s > 0 ? Math.PI - 1.35 : 1.35); leaf.box(0, 0.98, 0.16, 2.4, -0.03, 0.03, '#8a2f2b', { skip: 'b' }); for (const y of [0.4, 1.25, 2.1]) leaf.box(0.03, 0.95, y - 0.05, y + 0.05, -0.065, 0.065, '#722622', { skip: 'b' });
  // wall of round field stones in pale mortar with a tiled cap, from the gate to the corner of the yard and back along its side
  const a = C2 + 2 * W + 0.1, XW = 11.6;
  for (const [q, p0, p1] of [[s > 0 ? g : g.at(0, 0, 0), s > 0 ? a : -XW, s > 0 ? XW : -a], [k.at(s * XW, 0, s * Math.PI / 2), s > 0 ? -zg : -3, s > 0 ? 3 : zg]]) {
    for (const turn of [0, Math.PI]) stoneFace(turn ? q.at(0, 0, Math.PI) : q, turn ? -p1 : p0, turn ? -p0 : p1, 0, 1.35, 0.22, { size: turn ? 1.4 : 0.58, row: turn ? 0.68 : 0.34, hex: '#a5957c', joint: '#dcd6c8', amt: 0.24, deep: 2.5 });
    cap(q, p0, p1, 1.35, { t: 0.44, step: 0.62 }); for (const u of [p0, p1]) q.box(u - 0.04, u + 0.04, -1, 1.5, -0.21, 0.21, '#a5957c', { skip: 'tb' });
  }
}
g.beam([-C2, 2.62, 0], [C2, 2.62, 0], 0.16, 0.2, RED, { ends: '' }); quad(g, -C2, C2, 2.7, mid.plate, 0, '#7d3a31'); quad(g.at(0, 0, Math.PI), -C2, C2, 2.7, mid.plate, 0, '#7d3a31');
nameBoard(g, '任城衙門', { y: 2.62, z: GD + 0.14, size: 0.36, lean: 0.14, ground: '#262120', ink: '#ece6d8', rim: '#3a2a24', edge: 0.06 });
floor(g, -C2 + 0.02, C2 - 0.02, -GD - 0.5, GD + 0.5, 0.1, '#b9b09d'); g.box(-C2, C2, -1.5, 0.095, -GD - 0.5, GD + 0.5, '#a79f8e', { skip: 'tb' });
path(k, 0, 1.8, -5 + EZ + 1.4, zg - GD - 0.7, 0.03, { irregular: true, step: 0.95, cols: 2, hex: '#bfb7a3' });
oldTree(k, -9, 5.6, 0, { h: 9.5, r: 2.7, seed: 5, shadeHex: '#6d3f1f', midHex: '#a4632b', sunHex: '#c58440' });

const XG = C2 + 2 * W + 0.15, box = (s, a, b, z0, z1, y) => [Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1, y];
await publish(k, {
  id: 'yesan-daeheung-dongheon', name: '예산대흥동헌및아문', en: 'Magistrate Hall and Gate of Daeheung, Yesan', gu: '충남 예산군', enGu: 'Yesan, Chungnam', ...at, code: '21-0001740000000-34', level: 39.2,
  footprint: [[-12.2, -9.4], [12.2, -9.4], [12.2, zg + 2.4], [-12.2, zg + 2.4]],
  coll: [[-EX, EX, -5 - EZ, -5 + EZ, Y], [-X, X, -5 - Z, -5 + Z, F], [-X - 0.12, xo + 0.1, -5 - Z - 0.12, -5 + zi + 0.1, h.top], ...flight(-B * 1.5, 4.6, -5 + EZ, Y, 0, 3, 0.36), ...posts(h.S.s.P.map(x => [x, -5 + Z]), h.top, 0.17), [xo, X, -5 - Z - 0.06, -5 - Z + 0.06, F + 0.45], [X - 0.06, X + 0.06, -5 - Z, -5 + Z, F + 0.45], [xo, X, -5 + Z - 0.06, -5 + Z + 0.06, F + 0.45],
    [-C2, C2, zg - GD - 0.5, zg + GD + 0.5, 0.1], ...[-1, 1].flatMap(s => [box(s, C2 - 0.3, XG, zg - GD - 0.05, zg + GD + 0.05, 2.6), box(s, XG, 11.8, zg - 0.22, zg + 0.22, 1.65), box(s, 11.38, 11.82, -3, zg, 1.65)])],
  notes: {
    documented: 'two buildings, the hall founded in 1407 and used as township office from 1914, taken apart and restored in 1979, and its gate. The size of the hall, 6 bays (14.4 m) by 2 bays (4.8 m) with eaves at 3.3 m and a single row of rafters: tourist information of the site, https://www.ktriptips.com/kor/tourspot/1166019 .',
    seen: 'dark red timber, ochre plaster, dark lattice doors behind a porch floor, the open floor with a railing at the right end, broad steps left of the middle, shrubs; the gate with a raised middle bay, two white bays with a grey blue foot on each side, the board in four characters, walls of field stones with tiled caps.',
    estimated: 'place and heading of both buildings and the distance between them (no outline is mapped), the rooms, the rear, all sizes of the gate, the course of the yard wall, which stays open behind.',
    left: 'the memorial stones and other monuments near the gate.',
  },
});
