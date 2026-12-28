// The hall of the magistrate of Buyeo (1869) and his house to the north-east of it, below Busosan. The record has three buildings and its point lies halfway between two
// mapped outlines that fit the documented bays: 32.5 by 10 m (the guesthouse, 84 m to the west, not in this model) and 16 by 9.5 m (this hall); a third one fits the house.
import { panel } from '../halls-south/parts-doors.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { openLeaves } from '../houses3/parts-panels.mjs';
import { nameBoard } from './parts-names.mjs';
import { band, innerPosts, office, run } from './parts-office.mjs';
import { stepStones, tileChimney } from './parts-stone.mjs';
import { open, publish, quad } from './parts-site.mjs';

const at = { lat: 36.284964, lon: 126.913133, ry: 0.049 };
const WOOD = '#6d594a', DARK = '#54433a', CLAY = '#c9a77c', WHITE = '#eae7de', BOARD = '#92704f';
const s = await open({ ...at, seed: 419, wood: 'dark', tint: { timber: WOOD, red: '#6a5546', redDark: '#4a3b31', green: '#5f4d40', greenHi: '#8d745c', soffit: '#b08d66', stoneHi: '#c0b7a6', board: '#7d6350' } }), { k, ground, sea } = s;
const lowBase = { faces: 'sew', dressed: true, hex: '#aaa190', top: '#c4b397' };

// ==== hall of the magistrate: no brackets, three bays of floor behind boarded shutters on the left, two heated rooms with a porch on the right ==========
const YH = 0, m = k, Y = 0.3, D = 0.82, B = 2.7;
const h = office(m, { bx: Array(5).fill(B), bz: [3.3, 3.3], y: Y, H: 2.72, B: 0.24, r: 0.15, col: WOOD, beam: DARK, plateCol: WOOD, zone: CLAY, foot: 0.14, colN: 7, square: true },
  { over: 1.4, rise: 2.95, lift: 0.5, split: 0.42, gable: '#c39e86', tiles: 'sew', tileHex: '#dedbd0', course: 0.42, rearCourse: 0.62, rafters: 0.6, rows: 2 }, { crest: 0.45 });
const P = h.S.s.P, up = h.top - 0.34, front = m.at(0, h.Z), rear = h.S.n.f.at(0, h.Z), RB = h.S.n.P, zp = h.Z - 1.3;
const boards = openLeaves({ wood: DARK, white: BOARD, wall: CLAY, w: 1.42, h: 1.42, ear: 0.56, sill: 0.08 }), papers = openLeaves({ wood: DARK, white: WHITE, wall: CLAY, w: 1.3, h: 1.42, ear: 0.56, sill: 0.08 });
const shut = (f, a, b, leaf) => { quad(f, a, b, Y, D - 0.12, 0, CLAY); band(f, a, b, D - 0.1, D + 0.24, { n: 5, wood: DARK, hex: '#6f5a49' }); leaf(f, a, b, D + 0.28, up); };
for (let i = 0; i < 3; i++) { const a = P[i] + 0.14, b = P[i + 1] - 0.14; quad(front, a, b, Y, D, 0, CLAY); panel(front, a, b, D, up, { t: 'plank', n: 4, sill: 0.08, top: 0.82, leaf: BOARD, wood: DARK, fill: CLAY }); }
for (let i = 0; i < 5; i++) shut(rear, RB[i] + 0.14, RB[i + 1] - 0.14, i < 2 ? papers : boards);
for (const [a, b] of [[-h.Z, 0], [0, h.Z]]) shut(h.S.w.f.at(0, h.X), a + 0.14, b - 0.14, boards);
{ const e = h.S.e.f.at(0, h.X); shut(e, -zp + 0.1, 0.55, papers); shut(e, 0.75, h.Z - 0.14, papers); e.box(-h.Z + 0.1, -zp - 0.1, D - 0.35, D - 0.12, -0.06, 0.06, WOOD); }
run(m.at(0, zp), P.slice(3), D, up, [{ t: 'door', n: 2, kind: 'grid', foot: 0.12, sill: 0.08, side: 0.5, top: 0.84, leaf: DARK, wood: DARK, fill: CLAY, paper: WHITE, lit: true }], 0.12);
panel(m.at(P[3], 0, Math.PI / 2), -h.Z + 0.12, -zp - 0.08, D, up, { t: 'wall', fill: CLAY, wood: DARK, rails: [0.5], posts: 0 });
innerPosts(m, [[P[3], zp], [P[4], zp], [P[5], zp]], Y, h.plate, 0.11, WOOD, 6);
deck(m, [P[3], P[5]], [zp, h.Z], D, { hex: '#8d6f55', along: 'z', gap: 0.36, edges: 's', under: false }); hollow(front, P[3] + 0.12, P[5], Y, D - 0.16, -0.14);
nameBoard(m, '超然堂', { x: P[1] + B / 2, y: up - 0.06, z: h.Z + 0.28, size: 0.34, lean: 0.26, ground: '#e3d6b8', ink: '#2b241e', rim: DARK });
terrace(m, -h.X - 1.2, h.X + 1.2, -h.Z - 1, h.Z + 1.25, Y, { ...lowBase, size: 0.75, row: 0.3 }); stepStones(m, [(P[3] + P[4]) / 2, (P[4] + P[5]) / 2], h.Z + 0.3, Y, { w: 1, d: 0.42, h: 0.26 });
const cx = (P[3] + P[4]) / 2 + 0.4, cz = -h.Z - 1.9; tileChimney(m, cx, cz, 0, { w: 1.02, h: 2.7 }); m.box(cx - 0.3, cx + 0.3, -0.3, 0.42, cz + 0.4, -h.Z + 0.1, '#8d7a63', { low: 0.7 }); // flue from the rooms
for (let i = 0; i < 12; i++) { const x = -h.X - 0.4 + 2.55 * (i % 6) + (i > 5 ? 0.9 : 0), z = -h.Z - (i > 5 ? 5.4 : 3.6); m.cyl(x, z, -0.2, 0.1, 0.52, 0.47, 9, '#bdb5a3', { cap: true, low: 0.7 }); }
s.solid(m, -h.X - 1.2, h.X + 1.2, -h.Z - 1, h.Z + 1.25, Y); s.solid(m, -h.X - 0.1, P[3], -h.Z - 0.1, h.Z + 0.1, h.top); s.solid(m, P[3], h.X + 0.1, -h.Z - 0.1, zp + 0.05, h.top); s.solid(m, P[3], h.X, zp, h.Z, D); s.poles(m, [[P[4], h.Z], [P[5], h.Z]], h.top, 0.16); s.solid(m, cx - 0.5, cx + 0.5, cz - 0.5, cz + 0.5, 3);

// ==== house of the magistrate: three bays of open floor between two rooms, old stones under it =====================================================
const nx = 30, nz = -18, NB = 0.42, YN = ground(nx, nz + 2.5) + NB, n = k.at(nx, nz, 0, YN);
const v = office(n, { bx: Array(5).fill(2.65), bz: [2.85, 2.85], y: 0, H: 2.7, B: 0.22, r: 0.15, col: WOOD, beam: DARK, plateCol: WOOD, zone: CLAY, foot: 0.24, colN: 7 },
  { over: 1.25, rise: 2.45, lift: 0.46, split: 0.42, gable: '#c39e86', tiles: 's', tileHex: '#dedbd0', course: 0.56, rearCourse: 1.2, rafters: 0.8, rows: 2 }, { crest: 0.42 });
const Q = v.S.s.P, vt = v.top - 0.34, room = { t: 'door', n: 2, kind: 'grid', foot: 0.2, sill: 0.3, side: 0.55, top: 0.82, leaf: DARK, wood: DARK, fill: CLAY, paper: '#e2d9c2' }, clay = { t: 'wall', fill: CLAY, wood: DARK, rails: [0.45], posts: 1 };
run(n.at(0, v.Z), Q, 0.05, vt, [room, null, null, null, room]); run(v.S.n.f.at(0, v.Z), v.S.n.P, 0.05, vt, [clay, { t: 'plank', n: 2, sill: 0.5, top: 0.8, side: 0.4, leaf: BOARD, wood: DARK, fill: CLAY }]);
for (const c of 'ew') run(v.S[c].f.at(0, v.X), v.S[c].P, 0.05, vt, [clay]); for (const [x, q] of [[Q[1], 1], [Q[4], -1]]) run(n.at(x, 0, q * Math.PI / 2), [-v.Z, 0, v.Z], 0.5, vt, [clay, { ...room, sill: 0.1 }]);
quad(n.at(0, -v.Z + 0.03), Q[1], Q[4], 0.5, vt, 0, '#8f7a62'); deck(n, [Q[1], Q[4]], [-v.Z, v.Z], 0.5, { hex: '#8d6f55', along: 'x', gap: 0.5, edges: 's', under: false }); hollow(n.at(0, v.Z), Q[1], Q[4], 0, 0.36, -0.14);
terrace(n, -v.X - 1, v.X + 1, -v.Z - 0.9, v.Z + 1.2, 0, { ...lowBase, bottom: -NB, size: 1.2, row: 0.42 });
steps(n.at(0, v.Z + 1.2), 2, 0, -NB, { cheek: '', rise: 0.2 }); s.treads(n.at(0, v.Z + 1.2), 2, 0, -NB, { rise: 0.2 });
s.solid(n, -v.X - 1, v.X + 1, -v.Z - 0.9, v.Z + 1.2, 0); s.solid(n, Q[1], Q[4], -v.Z, v.Z, 0.5); s.solid(n, Q[0] - 0.1, Q[1], -v.Z - 0.1, v.Z + 0.1, v.top); s.solid(n, Q[4], Q[5] + 0.1, -v.Z - 0.1, v.Z + 0.1, v.top); s.solid(n, Q[1], Q[4], -v.Z - 0.1, -v.Z + 0.1, v.top);

oldTree(k, -11.6, -8.4, 0, { h: 9, r: 2.8, girth: 0.34, seed: 4 }); s.solid(k, -11.9, -11.3, -8.7, -8.1, 3);
await publish(k, {
  id: 'buyeo-dongheon', name: '부여동헌', en: 'Magistrate Offices of Buyeo', gu: '부여', enGu: 'Buyeo', ...at, code: '21-0000960000000-34',
  yards: [{ level: sea, outline: [[-9, -9.6], [9.4, -9.6], [9.4, 7.5], [-9, 7.5]], edge: 3, reach: 12 }, { level: sea + YN - NB, outline: [[21, -22.4], [39, -22.4], [39, -11.4], [21, -11.4]], edge: 2, reach: 9 }], // even lawns, the first one as in the photographs
  footprint: [[-14, -10], [14, -10], [20.6, -23.4], [39.4, -23.4], [39.4, -12], [21, -12], [10.4, 6.4], [-9.6, 6.4]], coll: s.coll,
  notes: {
    documented: 'the hall of the magistrate, built in 1869: 5 by 2 bays without brackets under a hip and gable roof, three boarded bays on the left, two heated rooms with a porch on the right, the board Choyeondang. The house of the magistrate: 5 by 2 bays, three bays of open floor between two rooms.',
    seen: 'only the hall of the magistrate is in the photographs: bare grey brown timber, clay walls, shutters of boards and of white paper folded back, a low panelled band under the windows, reddish gables, a free standing chimney of laid tiles behind the rooms, a low stone base, old round stones in the lawn behind.',
    estimated: 'which mapped outline is which building (from the size, the number of bays and the place of the official point), all heights and bay widths, the front of the hall, the whole look of the house beyond its bays, the number of old stones, the ground between the buildings.',
    left: 'the guesthouse of the same year, which stands about 84 m to the west, the rooms inside and what stands between the buildings.',
  },
});
