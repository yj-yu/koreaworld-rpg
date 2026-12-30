// Hall of the magistrate of Boeun, thought to be of the late 17th century: 7 by 3 bays, a boarded porch along the whole front, four bays of open hall on the right whose
// right end and rear strip lie higher, three heated rooms on the left. Mapped: 22 by 12 m, read as the eaves. Its single gate stands apart at the left.
import { fence } from '../gwana-east/parts-fence.mjs';
import { openRoof } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { postGate } from '../houses/parts-garden-wall.mjs';
import { tallBase } from '../gwana-east/parts-gate.mjs';
import { band, innerPosts, office, run } from './parts-office.mjs';
import { flowerLeaf } from './parts-bays.mjs';
import { open, publish, quad } from './parts-site.mjs';

const at = { lat: 36.484526, lon: 127.715426, ry: 0.0368 };
const WOOD = '#6b3426', DARK = '#4a241c', CLAY = '#e4dabd', CREAM = '#e8d9a4';
const s = await open({ ...at, seed: 433, wood: 'painted', tint: { timber: WOOD, red: '#6a3527', redDark: '#46231b', green: '#5b2e23', greenHi: '#8a5240', soffit: '#a98f6c', stoneHi: '#c3baa8', board: '#5f3024' } }), { k } = s;
const pal = { seat: '#5b2c21', wing: '#7a4030', wing2: '#6b3527', arm: '#63301f', block: '#8a5240', beam: '#5f2f23' };

// ==== frame: posts of the porch on square stones, tall ones under the open hall; one round of carved tongues, a round disc board in every bay =================
const Y = 0.24, D = 1.02, F = Y + 0.74, B = 2.66, bx = Array(7).fill(B), bz = [2.2, 4.3, 2.2];
const h = office(k, { bx, bz, y: Y, H: 3.55, B: 0.52, r: 0.19, col: WOOD, beam: DARK, plateCol: '#5f2f23', zone: CREAM, foot: 0, stone: null, colN: 8, inner: [[3, 2], [4, 2], [5, 2], [6, 2], [4, 1], [5, 1], [6, 1]] },
  { over: 1.65, rise: 3.45, lift: 0.7, split: 0.42, double: true, gable: '#5b2f24', tiles: 'sew', tileHex: '#d5d2c6', course: 0.42, rearCourse: 1, rafters: 0.62, rows: 2 },
  { crest: 0.55, heads: { pal, front: 'se', fine: false, reach: 0.5, wings: 2, corners: [[1, 1], [-1, 1], [1, -1]] } });
const P = h.S.s.P, X = h.X, Z = h.Z, up = h.top - 0.34, zp = Z - bz[2], zr = -Z + bz[0], front = k.at(0, Z);
for (const c of 'sewn') h.S[c].P.slice(1).forEach((b, i) => { const x = (b + h.S[c].P[i]) / 2, f = h.S[c].f; f.poly(Array.from({ length: 8 }, (_, j) => [x + 0.17 * Math.cos(j * Math.PI / 4), h.top + 0.27 + 0.17 * Math.sin(j * Math.PI / 4), h.S[c].d + 0.02]), '#5a2c21'); });
for (const [i, x] of P.entries()) tallBase(k, x, Z, Y - 0.02, i > 2 ? Y + 0.5 : Y + 0.16, { w0: 0.5, w1: 0.42, hex: '#c9b79a', deep: 0.3 });
for (const z of [-Z, zr, zp]) tallBase(k, X, z, Y - 0.02, Y + 0.3, { w0: 0.5, w1: 0.42, hex: '#cfc0a4', deep: 0.3 });

// ==== porch and hall floors: the right bay and the strip along the rear one step higher ========================================================
const wood = { hex: '#8a7058', gap: 0.46, under: false };
deck(k, [P[2], X], [zr, Z + 0.06], F, { ...wood, along: 'z', edges: 's' }); deck(k, [P[0], P[2]], [zp, Z], F, { ...wood, along: 'z', edges: '' });
deck(k, [P[6], X], [-Z, zp], F + 0.32, { ...wood, along: 'x', edges: 'sw' }); deck(k, [P[3], P[6]], [-Z, zr], F + 0.32, { ...wood, along: 'x', edges: 's' });
hollow(front, P[3], X, Y, F - 0.14, -0.5); hollow(h.S.e.f.at(0, X), -Z, Z, Y + 0.3, F - 0.14, -0.2);
for (const [a, b, z] of [[P[4], P[6], zr], [P[6], X, zp]]) band(k.at(0, z), a, b, F + 0.34, F + 0.72, { n: 4, wood: DARK, hex: '#6b3a2b' }); // panelled rail at the raised floor
band(k.at(P[6], 0, -Math.PI / 2), zr, zp, F + 0.34, F + 0.72, { n: 5, wood: DARK, hex: '#6b3a2b' });

// ==== under the rooms: cobbles in white mortar with two round fire holes, long stones to step up from =========================================
for (const [a, b, top] of [[P[0] + 0.16, P[1] - 0.16, F + 0.5], [P[1] + 0.16, P[2] - 0.16, F - 0.12], [P[2] + 0.16, P[3] - 0.16, F - 0.12]]) stoneFace(front, a, b, Y, top, 0.02, { size: 0.3, row: 0.24, hex: '#a98d6c', joint: '#e2dccf', deep: 0 });
for (const x of [P[2] - 0.55, P[2] + 0.75]) for (const [r, c, d] of [[0.2, '#a5583c', 0.06], [0.13, '#1c1512', 0.065]]) front.poly(Array.from({ length: 10 }, (_, j) => [x + r * Math.cos(j * Math.PI / 5), Y + 0.33 + r * Math.sin(j * Math.PI / 5), d]), c);
k.box(P[2] + 1.25, P[3] + 0.9, 0, Y + 0.42, Z + 0.28, Z + 0.86, '#c2bfb6', { amt: 0.1, low: 0.75 }); k.box(X + 0.3, X + 0.9, 0, Y + 0.36, 0.4, 2, '#c2bfb6', { amt: 0.1, low: 0.75 });
band(front, P[0] + 0.16, P[1] - 0.16, F + 0.52, F + 0.92, { n: 4, wood: DARK, hex: '#6b3a2b' }); for (const i of [1, 2]) band(front, P[i] + 0.16, P[i + 1] - 0.16, F, F + 0.42, { n: 4, wood: DARK, hex: '#6b3a2b' });

// ==== rooms behind the porch, folding flower leaves towards the hall, clay and boards outside ==================================================
const clay = { t: 'wall', fill: CLAY, wood: DARK, rails: [0.5], posts: 0 }, door = { t: 'door', n: 2, kind: 'none', foot: 0, sill: 0.3, side: 0.62, top: 0.74, leaf: DARK, wood: DARK, fill: CLAY, paper: '#6d3a2c' };
run(k.at(0, zp), P.slice(0, 4), F, up + 0.1, [{ ...clay, posts: 1 }, { ...door, side: 0.8 }, { ...door, paper: '#ece6d4', lit: true, side: 0.7 }], 0.13);
const hall = k.at(P[3], 0, Math.PI / 2), n = 4, w = (zp - zr - 0.3) / n; for (let i = 0; i < n; i++) flowerLeaf(hall, -zp + 0.15 + w * i, -zp + 0.15 + w * (i + 1), F + 0.08, up - 0.4, { wood: DARK, paper: '#ddd3ba' });
quad(hall, -zp, -zr, up - 0.4, up + 0.1, 0, CLAY); panel(hall, -zr + 0.12, Z - 0.12, F + 0.3, up, { t: 'plank', n: 2, sill: 0.1, top: 0.8, leaf: '#6b3a2b', wood: DARK, fill: CLAY });
innerPosts(k, [0, 1, 2].map(i => [P[i], zp]), Y, h.plate, 0.15, WOOD);
const shutters = { t: 'plank', n: 4, sill: 0.42, top: 0.86, leaf: '#6d3527', wood: DARK, fill: '#63301f', over: '#63301f' };
run(h.S.e.f.at(0, X), h.S.e.P, F + 0.05, up, [{ ...shutters, n: 2 }, { ...shutters, n: 6 }, { ...shutters, n: 2 }], 0.18); quad(h.S.e.f, -Z, Z, Y + 0.3, F + 0.05, X + 0.01, '#55291f');
run(h.S.n.f.at(0, Z), h.S.n.P, F + 0.05, up, [{ ...shutters, n: 2 }, shutters, shutters, shutters, clay, clay, clay], 0.18); quad(k.at(0, -Z + 0.04), P[3], X, F + 0.3, up, 0, '#54291f'); quad(k.at(X - 0.04, 0, -Math.PI / 2), -Z, Z, F + 0.3, up, 0, '#5b2d21');
run(h.S.w.f.at(0, X), h.S.w.P, F + 0.3, up, [{ ...clay, posts: 1 }], 0.18); for (const [f, a, b, d] of [[h.S.w.f, -Z, Z, X], [h.S.n.f, -P[3], X, Z]]) stoneFace(f, a, b, Y, F + 0.28, d + 0.02, { size: 0.55, row: 0.33, hex: '#a98d6c', joint: '#e2dccf', deep: 0 });
openRoof(k, h, { x0: P[3] + 0.05, frames: [P[4], P[5]], wood: '#7a4534', carved: '#8a5240', plaster: '#d9cdae', pitch: 0.62 });
for (const i of [3, 4, 5, 6]) k.beam([P[i], h.top + 0.12, zp], [P[i], h.top + 0.12, Z], 0.24, 0.34, '#6b3527', { ends: '' });

// ==== low granite edge round the hall, lattice fence, notice, gate with one pair of leaves =====================================================
const EX = X + 1.4, EZ = Z + 1.55, gx = -EX - 6.4, gz = -2.4;
terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sew', size: 1.9, row: 0.24, dressed: true, cope: 0.1, copeHex: '#c4c1b8', hex: '#b8b5ac', top: '#c2ab88' });
const zf = EZ + 3.4; for (const [a, b] of [[[-EX - 1.4, zf], [-1.1, zf]], [[1.1, zf], [EX + 1.4, zf]], [[EX + 1.4, zf], [EX + 1.4, -EZ]]]) { fence(k, [a, b], 0, { h: 0.95, foot: 0.12, hex: '#5a3d2f', field: 1.55, bar: 0.045, post: 2.4 }); s.solid(k, Math.min(a[0], b[0]) - 0.06, Math.max(a[0], b[0]) + 0.06, Math.min(a[1], b[1]) - 0.06, Math.max(a[1], b[1]) + 0.06, 1); }
infoBoard(k, -4.4, zf - 0.6, 0, { post: '#4a3b30', w: 1.1 });
const g = k.at(gx, gz, 0.1); postGate(g, { w: 1.35, d: 0.95, h: 2.2, rise: 0.72, over: 0.55, end: 0.5, r: 0.13, leaf: '#8a6543', gable: '#7a5740' }); for (const q of [-1, 1]) g.box(q * 0.68 - 0.22, q * 0.68 + 0.22, -0.4, 0.24, -0.72, 0.72, '#c4c1b8', { low: 0.8 });
s.solid(k, -EX, EX, -EZ, EZ, Y); s.solid(k, P[0], X, zp, Z, F); s.solid(k, P[3], P[6], zr, zp, F); s.solid(k, P[6], X, -Z, zp, F + 0.32); s.solid(k, P[3], P[6], -Z, zr, F + 0.32);
s.solid(k, P[0] - 0.12, P[3] + 0.08, -Z - 0.12, zp + 0.08, h.top); s.solid(k, P[3], X + 0.12, -Z - 0.12, -Z + 0.08, h.top); s.solid(k, X - 0.08, X + 0.12, -Z, Z, h.top); s.poles(k, P.map(x => [x, Z]), h.top); s.poles(k, [4, 5, 6].flatMap(i => [[P[i], zp], [P[i], zr]]), h.top); s.solid(g, -0.95, 0.95, -0.7, 0.7, 2.4);

await publish(k, {
  id: 'boeun-dongheon', name: '보은동헌', en: 'Magistrate Hall of Boeun', gu: '보은', enGu: 'Boeun', ...at, code: '21-0001150000000-33', level: 156.9,
  footprint: [[-EX - 1.8, -EZ - 0.3], [EX + 1.7, -EZ - 0.3], [EX + 1.7, zf + 0.4], [-EX - 1.8, zf + 0.4]], coll: s.coll,
  notes: {
    documented: 'a hall of 7 by 3 bays on one floor under a hip and gable roof: the front strip all boarded floor, four bays of open hall on the right, three heated rooms on the left, the east bay of the hall and its rear strip raised.',
    seen: 'red brown timber on square stones that are taller under the open hall, two rows of rafters, cream coloured boards with a dark disc between the column heads, cobbles in pale mortar with round fire holes under the rooms, panelled bands, leaves with a flower pattern towards the hall, boarded right end, long stones to step up from, a low granite edge, a brown lattice fence and a single gate with a tiled roof at the left.',
    estimated: 'the bay widths fitted to the mapped outline read as the eaves, heights, how deep each strip is, the rear, how much higher the raised floors lie, the place of the gate and the fence.',
    left: 'the buildings round the lawn.',
  },
});
