// Chungsindang, the hall of the magistrate of Dongnae (founded 1636, named 1711, taken down and rebuilt on its stones in 1977). 162 m2 of floor under a hip and
// gable roof with two rows of rafters, all openings painted green. The hall and the long building at its right are mapped, both outlines read as the eaves.
import { path, steps, terrace } from '../halls-south/parts-yard.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { yardWall } from '../houses2/parts-site.mjs';
import { nameBoard } from './parts-names.mjs';
import { bands, office, run } from './parts-office.mjs';
import { crownedStele, stepStones } from './parts-stone.mjs';
import { open, publish, quad } from './parts-site.mjs';

const at = { lat: 35.203319, lon: 129.08631, ry: -0.0491 };
const RED = '#5e2624', GREEN = '#1f8f6c', DEEP = '#2c6a57', PALE = '#cfd8c8';
const s = await open({ ...at, seed: 361, wood: 'painted', tint: { timber: RED, red: '#356b58', redDark: '#4a2320', green: DEEP, greenHi: '#c98a4c', soffit: '#6f9a86', stone: '#b59a72', stoneHi: '#c9bfae', board: '#6d3028' } }), { k } = s;
const pal = { seat: '#6d2e28', wing: '#3f8a74', wing2: '#b5663c', arm: DEEP, block: '#c9954c', beam: '#35786a' };

// ==== the hall: 7 by 4 bays, lattice leaves in every bay of the front, one pair open ==========================================================
const Y = 0.95, F = Y + 0.36, B = 2.68, bx = Array(7).fill(B), bz = [1.9, 2.4, 2.4, 1.9];
const h = office(k, { bx, bz, y: Y, H: 3.15, B: 0.5, r: 0.2, col: RED, beam: DEEP, plateCol: '#2d665b', zone: '#7fa08c', foot: 0.2, colN: 7 },
  { over: 1.5, rise: 3.15, lift: 0.62, split: 0.44, double: true, gable: '#8e8a7c', tiles: 's', tileHex: '#7f8583', course: 0.54, rearCourse: 1.2, plasterRidge: true, rafters: 0.84, rows: 2 },
  { crest: 0.6, heads: { pal, front: 's', fine: false, corners: [[1, 1], [-1, 1]], reach: 0.5, between: 1, board: { hex: '#3f8a74', heart: '#b8543c', w: 0.32 } } });
bands(h.S.s, h.top - 0.31); bands(h.S.e, h.top - 0.31);
const front = k.at(0, h.Z), P = h.S.s.P, up = h.top - 0.34;
const leaves = (n, o) => ({ t: 'door', n, kind: 'straight', foot: 0.26, sill: 0.08, side: 0.12, top: 0.86, leaf: GREEN, wood: RED, paper: '#86bfa6', board: '#1c8463', over: DEEP, fill: RED, ...o });
run(front, P, F, up, [leaves(2), leaves(3), leaves(3), null, leaves(3), leaves(3), leaves(3, { lit: true })], 0.17);
{ // the bay under the name board stands open, its white backed leaves folded against the posts
  const a = P[3] + 0.17, b = P[4] - 0.17; quad(front, a, b, F, up, -0.35, '#241e1a'); quad(front, a, b, up - 0.4, up, 0, DEEP); front.box(a, b, up - 0.46, up - 0.34, 0, 0.07, RED, { skip: 'new' });
  for (const q of [-1, 1]) { const g = k.at(q > 0 ? b - 0.05 : a + 0.05, h.Z + 0.04, q > 0 ? Math.PI + 1.15 : -1.15); g.box(0, 0.62, F + 0.06, up - 0.48, -0.025, 0.025, q > 0 ? GREEN : '#e6e4da', { skip: '' }); }
}
const white = { t: 'wall', fill: '#e2ddcf', wood: RED, rails: [0.36], posts: 1 }, plain = { ...white, posts: 0 }, small = { ...leaves(2), side: 0.35 };
for (const c of 'ew') run(h.S[c].f.at(0, h.X), h.S[c].P, Y + 0.05, up, [small, white, white, small], 0.17);
run(h.S.n.f.at(0, h.Z), h.S.n.P, Y + 0.05, up, [plain, plain, { ...small, kind: 'none' }], 0.17);
for (const S of Object.values(h.S)) quad(S.f, -S.half, S.half, Y - 0.05, F, S.d + 0.02, '#cfc8ba'); // plastered strip under the sills
nameBoard(k, '忠信堂', { x: 0, y: h.top - 0.36, z: h.Z + 0.42, size: 0.52, lean: 0.24, ground: '#1c1a1b', ink: '#efece2', rim: '#3a2f2b' });

// ---- high base of two courses of large yellow stones, stairs with sloped cheeks left of the middle, stepping stones before every bay ----------------
const EX = h.X + 1.35, EZ = h.Z + 1.45, sx = -B;
terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sew', size: 1.7, row: 0.42, dressed: true, cope: 0.12, copeHex: '#bfae90', hex: '#b1946a', top: '#b9ae9a', amt: 0.2 });
steps(k.at(sx, EZ), 1.7, Y, 0, { rise: 0.2, tread: 0.32, hex: '#c2a47a' }); s.treads(k.at(sx, EZ), 2.3, Y, 0, { rise: 0.2 });
stepStones(k, P.slice(1).map((x, i) => (x + P[i]) / 2), h.Z + 0.55, Y, { w: 1.3, d: 0.5, h: 0.2, hex: '#b3a68c' });
s.solid(k, -EX, EX, -EZ, EZ, Y); s.solid(k, -h.X - 0.2, h.X + 0.2, -h.Z - 0.2, h.Z + 0.12, h.top);

// ==== the long building at the right: five bays of green leaves on a pale modern base ========================================================
const w = k.at(19, 1.15, 0), YW = 0.5, wx = Array(5).fill(2.5), wz = [2.3, 2.3];
const v = office(w, { bx: wx, bz: wz, y: YW, H: 2.75, B: 0.2, r: 0.16, col: RED, beam: DEEP, plateCol: DEEP, zone: PALE, foot: 0.14, colN: 5 },
  { over: 1.15, rise: 1.95, lift: 0.25, split: 0.4, gable: '#8e8a7c', tiles: 's', tileHex: '#7f8583', course: 0.6, rearCourse: 1.4, lod: 2, rafters: 0.9, rows: 2 }, { crest: 0.45 });
run(w.at(0, v.Z), v.S.s.P, YW + 0.2, v.top - 0.34, [leaves(2, { kind: 'grid' })], 0.14); quad(w, -v.X, v.X, YW - 0.05, YW + 0.2, v.Z + 0.02, '#cfc8ba');
for (const c of 'ew') run(v.S[c].f.at(0, v.X), v.S[c].P, YW, v.top - 0.34, [plain], 0.14); run(v.S.n.f.at(0, v.Z), v.S.n.P, YW, v.top - 0.34, [plain], 0.14);
terrace(w, -v.X - 0.9, v.X + 0.9, -v.Z - 0.9, v.Z + 1.5, YW, { faces: 'sew', size: 1.4, row: 0.25, dressed: true, hex: '#d2d0c8', top: '#cbc7bb', amt: 0.05 });
steps(w.at(0, v.Z + 1.5), 1.5, YW, 0, { rise: 0.17, hex: '#d8d6cf' }); s.treads(w.at(0, v.Z + 1.5), 2.1, YW, 0, { rise: 0.17 });
s.solid(w, -v.X - 0.9, v.X + 0.9, -v.Z - 0.9, v.Z + 1.5, YW); s.solid(w, -v.X - 0.16, v.X + 0.16, -v.Z - 0.16, v.Z + 0.12, v.top);

// ==== yard: grass, flat stones towards both stairs, a ginkgo, four praise stones with carved caps, tiled wall =================================
const X0 = -EX - 0.4, X1 = 26.4, Z1 = 20.2, G = 0.05;
k.poly([[X0, G, Z1], [X1, G, Z1], [X1, G, EZ - 0.2], [X0, G, EZ - 0.2]], '#7f8a4c'); s.solid(k, X0, X1, EZ + 1.6, Z1, G);
path(k, sx, 1.3, EZ + 1.65, 15, G + 0.02, { irregular: true, step: 0.84, cols: 2, hex: '#b9b3a4' }); path(k, 19, 1.3, 6.2, 13, G + 0.02, { irregular: true, step: 0.84, cols: 2, hex: '#b9b3a4' });
path(k.at(sx, 13.6, Math.PI / 2), 0, 1.2, 0.7, 21, G + 0.022, { irregular: true, step: 0.9, cols: 2, hex: '#b9b3a4' });
[[9.4, 2.5, 'dragons'], [11.2, 1.85, 'shell'], [13, 2.1, 'scroll'], [14.8, 2.1, 'scroll']].forEach(([x, high, cap], i) => { crownedStele(k, x, 17.9, G, { h: high, cap, hex: i ? '#a99c88' : '#c2a698' }); s.solid(k, x - 0.55, x + 0.55, 17.5, 18.3, high); });
oldTree(k, -8.4, 9.6, 0, { h: 9.5, r: 2.7, girth: 0.3, seed: 5, shadeHex: '#8a7a26', midHex: '#c2a437', sunHex: '#dcc355' }); s.solid(k, -8.7, -8.1, 9.3, 9.9, 3);
for (const [x, z, r, q] of [[-10.6, 13.2, 0.8, 2], [-10.3, 15.6, 0.75, 6], [-9, 17.4, 0.8, 3], [-5.6, 17.9, 0.7, 4]]) bush(k, x, z, 0, r, { h: r * 0.9, seed: q });
yardWall(s, [[X0, 10.2, 0], [X0, Z1, 0], [X1, Z1, 0], [X1, 8.4, 0]], { h: 1.9, foot: 0.85, body: '#bdb5a4', stone: '#a49c8b', courses: 0, coarse: 3.4 });
infoBoard(k, 2.4, EZ + 0.8, 0, { post: '#7d7a73', w: 0.9 });

await publish(k, {
  id: 'busan-dongnae-chungsindang', name: '동래부 동헌 충신당', en: 'Chungsindang Hall of the Dongnae Magistracy, Busan', gu: '부산 동래구', enGu: 'Dongnae-gu, Busan', ...at, code: '21-0000010000000-21', level: 9.8,
  footprint: [[X0 - 0.4, -EZ - 0.4], [X1 + 0.3, -EZ - 0.4], [X1 + 0.3, Z1 + 0.3], [X0 - 0.4, Z1 + 0.3]], coll: s.coll,
  notes: {
    documented: 'the hall of the magistrate, founded in 1636 and named Chungsindang in 1711, taken down to its stones and restored after 1977: a hip and gable roof with two rows of rafters, 162 square metres of floor.',
    seen: 'seven bays of green lattice leaves between dark red posts, the open bay under the black board with three pale characters, the pale plaster of the ridges, the high base of yellow stones in courses with stairs left of the middle, stepping stones, the lower building at the right with five green bays on a pale base, grass with paths of flat stones, a ginkgo, four praise stones with carved caps (dragons, a shell, scrolls), the tiled wall.',
    estimated: 'the depth of four bays (from the floor area), bay widths, heights, the ends and the rear of both buildings, the painted bands, the exact place of the stones, the tree and the wall in the yard.',
    left: 'the boarded floor inside, the inscriptions on the stones, the unpainted building at the left end and the gate in the west.',
  },
});
