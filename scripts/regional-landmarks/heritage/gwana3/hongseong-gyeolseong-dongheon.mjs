// The offices of old Gyeolseong in Hongseong, moved here in 1665: the hall of the magistrate (5 by 3 bays), the book room (2 by 1.5 bays) under a plain hipped roof, the bent
// police office and the gate at the head of a flight of rough steps. Only the bent office is mapped (105 m2, 5 m from the official point, which lies on the lane);
// hall, book room and gate are set on the slope beside it so that the hill rises behind the hall as the photographs show it.
import { barredBay } from '../gwana-west/parts-openings.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { signboard } from '../halls-south/parts-hall.mjs';
import { stoneFace, steps, terrace } from '../halls-south/parts-yard.mjs';
import { risenGate } from '../halls3/parts-gate.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { yardWall } from '../houses2/parts-site.mjs';
import { nameBoard } from './parts-names.mjs';
import { innerPosts, office, run } from './parts-office.mjs';
import { open, publish, quad } from './parts-site.mjs';

const at = { lat: 36.524264, lon: 126.545016, ry: 1.66 };
const WOOD = '#6a5b50', DARK = '#4a3f38', WHITE = '#d9d0c0', OCHRE = '#b0a084';
const s = await open({ ...at, seed: 467, wood: 'dark', tint: { timber: WOOD, red: '#6d5c4e', redDark: '#4b3f36', green: '#5c4e43', greenHi: '#8d7a66', soffit: '#a38a6a', stone: '#a5977f', stoneHi: '#b3a68e', board: '#5d4d41' } }), { k, ground, sea } = s;
const stone = { size: 0.8, row: 0.4, hex: '#a3957c', joint: '#6d6455', amt: 0.24 }, roof = { tiles: 's', tileHex: '#c3c2bb', rows: 2 };
const lattice = { t: 'door', n: 4, kind: 'straight', foot: 0.24, sill: 0.08, side: 0.06, top: 0.9, leaf: '#55473d', wood: DARK, paper: '#8f8676', fill: WHITE }, clay = { t: 'wall', fill: WHITE, wood: DARK, rails: [0.36], posts: 1 }, bare = { ...clay, posts: 0 };

// ==== hall of the magistrate: posts and walls stand on a plinth of dressed blocks, three bays of porch between two closed bays =========================
const Y = 0.42, F = Y + 0.86, bx = Array(5).fill(2.35), bz = [2, 2.4, 1.4], h = office(k, { bx, bz, y: F - 0.06, H: 2.62, B: 0.22, r: 0.15, col: WOOD, beam: DARK, plateCol: WOOD, zone: OCHRE, foot: 0, stone: null, square: true },
  { ...roof, tiles: 'sew', over: 1.35, rise: 2.45, lift: 0.62, split: 0.44, gable: '#b8a68a', course: 0.62, rearCourse: 1.6, rafters: 1.05 }, { crest: 0.46 });
const P = h.S.s.P, X = h.X, Z = h.Z, up = h.top - 0.34, zp = Z - 1.4, front = k.at(0, Z);
for (const c of 'sew') stoneFace(h.S[c].f, -h.S[c].half - 0.14, h.S[c].half + 0.14, Y, F - 0.06, h.S[c].d + 0.14, { ...stone, deep: 0 }); quad(h.S.n.f, -X - 0.14, X + 0.14, -1, F - 0.06, Z + 0.14, '#94876f');
deck(k, [-X - 0.14, X + 0.14], [-Z - 0.14, Z + 0.14], F - 0.05, { t: 0.02, hex: '#a3957c', gap: 9, edges: '', under: false }); deck(k, [P[1], P[4]], [zp, Z + 0.02], F + 0.06, { hex: '#7d6a59', along: 'x', gap: 0.34, edges: 's', under: false });
for (const i of [0, 4]) { // closed bays: white plaster below, a row of bars or of lattice above
  const a = P[i] + 0.15, b = P[i + 1] - 0.15, m = F + (up - F) * 0.45; quad(front, a, b, F, m, 0, '#e4ddcf'); for (const y of [F + 0.06, m, up]) front.box(a, b, y - 0.06, y + 0.06, 0, 0.08, DARK, { skip: 'new' });
  if (i) panel(front, a, b, m, up, { ...lattice, t: 'window', foot: 0, sill: 0.08, top: 0.98, side: 0, lit: true }); else barredBay(front, a, b, m + 0.06, up - 0.06, { wood: DARK, n: 10 });
}
run(k.at(0, zp), P.slice(1, 5), F, up + 0.16, [{ ...lattice, n: 3 }], 0.12); innerPosts(k, [1, 2, 3, 4].map(i => [P[i], zp]), F, h.plate, 0.13, WOOD, 6);
for (const [i, q] of [[1, 1], [4, -1]]) panel(k.at(P[i], 0, q * Math.PI / 2), q > 0 ? -Z + 0.12 : zp + 0.1, q > 0 ? -zp - 0.1 : Z - 0.12, F, up, { ...clay, posts: 0 });
for (const c of 'ew') run(h.S[c].f.at(0, X), h.S[c].P, F, up, c === 'e' ? [clay, { ...lattice, t: 'window', n: 2, foot: 0, sill: 0.4, side: 0.55, top: 0.84 }, { ...clay, posts: 0 }] : [{ ...clay, posts: 0 }, clay, clay], 0.15);
run(h.S.n.f.at(0, Z), h.S.n.P, F, up, [bare], 0.15);
signboard(k, 0, h.top - 0.44, Z + 0.24, { w: 1.25, h: 0.42, n: 3, tilt: 0.14, ground: '#57483c', ink: '#d9d0ba', frame: DARK });
const EX = X + 1.2, EZ = Z + 1.15; terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sew', ...stone, size: 1.4, row: 0.21, hex: '#a08d74', top: '#a99b7d' });
steps(k.at(0, Z + 0.14), 2.3, F, 0, { cheek: '', rise: 0.21, tread: 0.32, hex: '#b7a88c' }); s.treads(k.at(0, Z + 0.14), 2.3, F, 0, { rise: 0.21 });
s.solid(k, -EX, EX, -EZ, EZ, Y); s.solid(k, -X - 0.14, X + 0.14, -Z - 0.14, Z + 0.14, F); s.solid(k, P[0] - 0.12, P[1] + 0.08, -Z - 0.1, Z + 0.1, h.top); s.solid(k, P[4] - 0.08, P[5] + 0.12, -Z - 0.1, Z + 0.1, h.top); s.solid(k, P[1], P[4], -Z - 0.1, zp + 0.08, h.top); s.poles(k, [[P[2], Z], [P[3], Z]], h.top, 0.16);

// ==== book room: two rooms behind a narrow porch, the four slopes of the roof meet in a short ridge ================================================
const b = k.at(14.6, 1.4), YB = 0.24, FB = YB + 0.42, v = office(b, { bx: [2.35, 2.35], bz: [2.4, 1.15], y: YB, H: 2.55, B: 0.18, r: 0.13, col: WOOD, beam: DARK, plateCol: WOOD, zone: OCHRE, foot: 0.12, square: true },
  { ...roof, tiles: 'sew', over: 1.05, rise: 1.7, lift: 0.4, split: 1, course: 0.54, rearCourse: 1.4, rafters: 1.2 }, { crest: 0.3 });
const vz = v.Z - 1.15, vt = v.top - 0.34, two = { ...lattice, n: 2, side: 0.5, kind: 'straight', foot: 0.2, paper: '#6f6455' }; run(b.at(0, vz), v.S.s.P, FB, vt, [two, { ...two, n: 1, side: 0.72 }], 0.12); innerPosts(b, [-1, 0, 1].map(i => [i * 2.35, vz]), YB, v.plate, 0.12, WOOD, 6);
panel(v.S.w.f.at(0, v.X), -v.Z + 0.12, vz - 0.1, YB, vt, { ...lattice, t: 'window', n: 2, foot: 0, sill: 0.5, side: 0.45, top: 0.86 }); panel(v.S.e.f.at(0, v.X), -vz + 0.1, v.Z - 0.12, YB, vt, bare); run(v.S.n.f.at(0, v.Z), v.S.n.P, YB, vt, [bare], 0.13);
deck(b, [-v.X, v.X], [vz, v.Z], FB, { hex: '#7d6a59', along: 'x', gap: 0.3, edges: 'sew', t: 0.18 }); signboard(b, 0.5, v.top - 0.42, v.Z + 0.22, { w: 0.85, h: 0.42, n: 2, tilt: 0.16, ground: '#e2ddd0', ink: '#2b2622', frame: WOOD });
terrace(b, -v.X - 0.7, v.X + 0.7, -v.Z - 0.6, v.Z + 0.7, YB, { faces: 'sew', ...stone, size: 0.9, row: 0.24, top: '#a99b7d' });
s.solid(b, -v.X - 0.7, v.X + 0.7, -v.Z - 0.6, v.Z + 0.7, YB); s.solid(b, -v.X, v.X, vz, v.Z, FB); s.solid(b, -v.X - 0.1, v.X + 0.1, -v.Z - 0.1, vz + 0.06, v.top);

// ==== police office on its mapped outline: a range of four bays with an arm of two bays towards the gate =============================================
const YO = 0.3, base = { y: YO, H: 2.5, B: 0.18, r: 0.13, col: WOOD, beam: DARK, plateCol: WOOD, zone: OCHRE, foot: 0.12, square: true }, low = { ...roof, over: 0.95, lift: 0.24, split: 0.42, gable: '#b8a68a', course: 0.76, rearCourse: 2, rafters: 1.6, lod: 2 };
const o = k.at(-11.3, 17.6), a = k.at(-7.7, 20.7, -Math.PI / 2), R = office(o, { ...base, bx: Array(4).fill(2.57), bz: [2.2, 2.2] }, { ...low, rise: 1.85 }, { crest: 0.3 });
const A = office(a.at(2.1, 0), { ...base, bx: [2.1, 2.1], bz: [1.75, 1.75], skipCol: i => !i }, { ...low, ends: ['joint', 'hip'], out: [2.2, 0.95], rise: 1.5, tiles: 'n' }, { crest: 0 });
const ot = R.top - 0.34, ways = { ...lattice, n: 2, side: 0.6, sill: 0.3, kind: 'none', paper: '#d9d2c2' }, af = a.at(2.1, 0);
run(o.at(0, R.Z), R.S.s.P.slice(0, 3), YO, ot, [ways], 0.13); run(R.S.n.f.at(0, R.Z), R.S.n.P, YO, ot, [bare], 0.13); for (const c of 'ew') run(R.S[c].f.at(0, R.X), R.S[c].P, YO, ot, [bare], 0.13);
run(af.at(0, A.Z), A.S.s.P, YO, ot, [bare, ways], 0.13); run(A.S.n.f.at(0, A.Z), A.S.n.P, YO, ot, [bare], 0.13); run(A.S.e.f.at(0, A.X), A.S.e.P, YO, ot, [bare], 0.13);
terrace(o, -R.X - 0.6, R.X + 0.6, -R.Z - 0.5, R.Z + 0.6, YO, { faces: 'sw', ...stone, size: 1.4, row: 0.3, top: '#a99b7d' }); terrace(af, -A.X, A.X + 0.6, -A.Z - 0.6, A.Z + 0.6, YO - 0.004, { bottom: -0.4, faces: 'sen', ...stone, size: 1.5, row: 0.35, top: '#a99b7d' });
s.solid(o, -R.X - 0.6, R.X + 0.6, -R.Z - 0.5, R.Z + 0.6, YO); s.solid(af, -A.X, A.X + 0.6, -A.Z - 0.6, A.Z + 0.6, YO); s.solid(o, -R.X - 0.1, R.X + 0.1, -R.Z - 0.1, R.Z + 0.1, R.top); s.solid(af, -A.X, A.X + 0.1, -A.Z - 0.1, A.Z + 0.1, A.top);

// ==== gate with a raised middle roof, its flight of field stones, walls on both sides and behind the hall ==============================================
const gx = 1.4, gz = 21.4, g = k.at(gx, gz), drop = -1.55, t = risenGate(g, { mid: 1.9, side: 1.35, depth: 1.3, h: 2.15, up: 0.72, rise: 0.75, wood: WOOD, beam: DARK, leaf: '#5d4d41', wall: OCHRE, pal: { seat: DARK, wing: WOOD, arm: WOOD, block: '#7d6a59', beam: DARK }, ajar: 1.35 });
nameBoard(g, '結城衙門', { y: t.top - 0.34, z: 0.98, size: 0.34, lean: 0.24, ground: '#2a2522', ink: '#e6dfcc', rim: DARK });
terrace(g, -t.x2 - 0.5, t.x2 + 0.5, -1.2, 1.35, 0.1, { faces: 's', bottom: drop, ...stone, size: 0.8, row: 0.4, top: '#b0a58d' });
steps(g.at(0, 1.35), 5.2, 0.1, drop, { cheek: '', rise: 0.165, tread: 0.36, hex: '#94897a', deep: 2 }); s.treads(g.at(0, 1.35), 5.2, 0.1, drop, { rise: 0.165, tread: 0.36 });
s.solid(g, -t.x2 - 0.5, t.x2 + 0.5, -1.2, 1.35, 0.1); for (const q of [-1, 1]) s.solid(g, Math.min(q * t.x1, q * t.x2), Math.max(q * t.x1, q * t.x2), -0.66, 0.66, t.top);
const wall = { h: 1.65, foot: 0.95, coarse: 2.6, courses: 0, body: '#b39f7e', stone: '#968a76' }, back = -7.4;
yardWall(s, [[-4.7, gz, 0], [gx - t.x2 - 0.15, gz, 0]], wall); yardWall(s, [[gx + t.x2 + 0.15, gz, 0], [19.4, gz, 0]], wall);
yardWall(s, [[19.4, gz, 0], [19.4, back, 0], [-9.4, back, 0], [-9.4, 4, 0]], { ...wall, coarse: 4.6, courses: 0 });

const level = Math.round((sea + ground(0, 9)) * 10) / 10;
await publish(k, {
  id: 'hongseong-gyeolseong-dongheon', name: '결성동헌', en: 'Magistrate Offices of Gyeolseong, Hongseong', gu: '홍성', enGu: 'Hongseong', ...at, code: '31-0003060000000-34', level, reach: 9,
  footprint: [[-9.8, back - 0.4], [19.8, back - 0.4], [19.8, gz + 0.5], [5, gz + 1.5], [-4.6, gz + 5.4], [-10.8, 26.4], [-18, 21.2], [-18, 14.2], [-9.8, 13.8]], coll: s.coll,
  notes: {
    documented: 'three buildings of the county office that was moved here in 1665: the hall of 5 by 3 bays under a hip and gable roof, the bent police office, the book room of 2 by 1.5 bays under a hipped roof.',
    seen: 'the hall of weathered timber on a plinth of dressed blocks and a low stone edge, steps before the middle bay, three bays of lattice doors behind a porch between two closed bays, bars in the left one and lattice in the right one; the book room with two doors behind a narrow porch and a pale board of two characters; the gate of three bays with a higher middle roof, the board Gyeolseongamun, a wide flight of rough steps; earth walls with tiles on field stones.',
    estimated: 'the places of the hall, the book room and the gate and the heading (only the bent building is mapped; the hill rises behind the hall in the photographs, which fits a front to the east), all sizes, the whole look of the police office except its plan, the rear sides, the level of the yard, the strokes on the boards of the hall and the book room.',
    left: 'the old trees, the notice at the foot of the steps and the stacked tiles beside the book room.',
  },
});
