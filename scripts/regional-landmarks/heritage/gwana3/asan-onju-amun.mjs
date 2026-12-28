// Gate Onjuamun (rebuilt 1871) and hall of the magistrate of old Onyang in Asan. The gate is a hall on stilts of 3 by 2 bays, its posts on tapered stones 1.5 m high;
// the hall of 6 by 2 bays stands higher up the yard behind it. Both are mapped (11 by 8 m and 19.5 by 7.5 m, read as the eaves); each sits on the ground it has there.
import { gateLeaves, tallBase } from '../gwana-east/parts-gate.mjs';
import { apron } from '../gwana-west/parts-base.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { path, terrace } from '../halls-south/parts-yard.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { yardWall } from '../houses2/parts-site.mjs';
import { gyeja } from '../pavilions/parts-railing.mjs';
import { openRoof } from '../gwana-west/parts-frame.mjs';
import { nameBoard } from './parts-names.mjs';
import { bands, innerPosts, office, run } from './parts-office.mjs';
import { stepStones } from './parts-stone.mjs';
import { cloudBoard, tower } from './parts-tower.mjs';
import { open, publish, quad } from './parts-site.mjs';

const at = { lat: 36.761938, lon: 127.018654, ry: 0.3068 };
const RED = '#772722', DEEP = '#2b6857', TEAL = '#3c7f72', WHITE = '#e6e3da';
const s = await open({ ...at, seed: 389, wood: 'painted', tint: { timber: RED, red: '#2f6d5a', redDark: '#4a231d', green: DEEP, greenHi: '#c77f4a', soffit: '#6f927c', stoneHi: '#c6bfae', board: '#6d3028' } }), { k, ground, sea } = s;
const pal = { seat: '#7a3a2f', wing: '#3f8a74', wing2: '#4a62a0', arm: DEEP, block: '#c9854c', beam: '#35786a' };

// ==== gate =========================================================================================================================
const X = 3.45, Z = 2.1, G0 = Math.max(0.12, s.high(0, 0, 4.2, 2.9) + 0.06), YS = G0 + 1.5, F = G0 + 3.05, g = k;
const t = tower(g, {
  frame: { bx: [2.2, 2.5, 2.2], bz: [Z, Z], y: YS, H: 3.35, B: 0.56, r: 0.18, col: RED, beam: DEEP, plateCol: '#2d665b', zone: '#6f9a84', colN: 7, inner: [[1, 1], [2, 1]] },
  roof: { over: 1.85, rise: 2.3, lift: 0.62, split: 0.46, gable: '#33594d', tiles: 'sew', tileHex: '#9ea39f', course: 0.5, rearCourse: 1, rafters: 0.72, rows: 2 },
  extra: { crest: 0.5, heads: { pal, front: 's', back: 'ew', fine: false, reach: 0.55, between: 1, board: { hex: '#3f8a74', w: 0.34 }, corners: [[1, 1], [-1, 1]] } },
  F, out: 0.5, wood: { beam: RED, board: '#6d3b2e' }, rafters: { wood: '#3a7466', carved: '#4f9a83', plaster: '#c9cdb6', pitch: 0.9 },
});
bands(t.S.s, t.top - 0.3, 0.24, ['#c9693f', '#e3d9b8', '#34567f']);
for (const S of Object.values(t.S)) S.P.slice(1).forEach((b, i) => S.f.beam([S.P[i] + 0.16, t.top - 0.52, S.d], [b - 0.16, t.top - 0.52, S.d], 0.08, 0.1, TEAL, { ends: '' }));
const gx = t.S.s.P, stones = gx.flatMap(x => [-Z, 0, Z].map(z => [x, z]));
for (const [x, z] of stones) tallBase(g, x, z, G0, YS + 0.02, { w0: 0.74, w1: 0.48, hex: '#bab5a9' });
gyeja(g, [[-t.RX, t.RZ], [t.RX, t.RZ], [t.RX, -t.RZ], [-t.RX, -t.RZ], [-t.RX, t.RZ]], F, { gap: 1.5, c: '#64897a', board: '#4f6f63', h: 0.62, apron: 0.02 });
for (const [f, L, d] of [[g, t.RX, t.RZ], [g.at(0, 0, Math.PI / 2), t.RZ, t.RX], [g.at(0, 0, -Math.PI / 2), t.RZ, t.RX], [g.at(0, 0, Math.PI), t.RX, t.RZ]]) f.box(-L, L, F - 0.34, F + 0.02, d - 0.05, d + 0.08, RED, { skip: 'n', low: 0.7 });
// doors on the middle line: the wide bay open, the side bays shut under a strip of upright bars; boarded walls at both ends
for (const turn of [0, Math.PI]) {
  const f = g.at(0, 0, turn), y1 = G0 + 2.1;
  for (const q of [-1, 1]) {
    const a = q > 0 ? 1.25 + 0.2 : -X + 0.2, b = q > 0 ? X - 0.2 : -1.25 - 0.2; gateLeaves(f, a, b, G0 + 0.12, y1, { hex: '#6d2320', wood: '#5b1f1c', boards: 2, z: 0.04 });
    quad(f, a, b, y1, F - 0.4, 0, '#2b1b18'); for (let i = 0; i <= 8; i++) quad(f, a + (b - a) * i / 8 - 0.025, a + (b - a) * i / 8 + 0.025, y1, F - 0.4, 0.03, '#6d2a23');
    const leaf = g.at(q * 1.03, 0, q > 0 ? Math.PI + 1.45 : -1.45); if (!turn) leaf.box(0, 0.98, G0 + 0.12, F - 0.55, -0.035, 0.035, '#6d2320', { skip: '', amt: 0.1 });
  }
}
g.box(-X, X, -0.6, G0 + 0.1, -0.14, 0.14, '#a49a86', { low: 0.7 }); g.beam([-1.2, F - 0.46, 0], [1.2, F - 0.46, 0], 0.2, 0.2, RED);
for (const c of 'ew') run(t.S[c].f.at(0, X), t.S[c].P, G0 + 0.05, F - 0.36, [{ t: 'plank', n: 1, sill: 0.02, top: 1, leaf: '#7b2f28', wood: RED, rails: [0.12, 0.5, 0.9] }], 0.2);
for (const q of [-1, 1]) for (const z of [Z, -Z]) cloudBoard(g.at(q * X, z, q > 0 ? 0 : Math.PI), 0.16, 0.56, G0 + 1.55, F - 0.34, { hex: '#4d568f', curl: '#8f86b8' });
nameBoard(g, '溫州衙門', { y: t.top - 0.36, z: Z + 0.62, size: 0.46, lean: 0.24, ground: '#26407f', ink: '#efece0', rim: '#3d6b60', inner: '#c98a6a' });
terrace(g, -X - 0.75, X + 0.75, -Z - 0.75, Z + 0.85, G0, { faces: 'sewn', size: 1.8, row: 0.2, dressed: true, hex: '#b9b2a2', top: '#c3bbaa' });
s.solid(g, -X - 0.75, X + 0.75, -Z - 0.75, Z + 0.85, G0); s.solid(g, -t.RX, t.RX, -t.RZ, t.RZ, F, F - 0.45); s.poles(g, stones, YS, 0.34); s.poles(g, stones, t.top, 0.18, YS);
for (const q of [-1, 1]) { s.solid(g, Math.min(q * 1.25, q * X), Math.max(q * 1.25, q * X), -0.12, 0.12, F - 0.4); s.solid(g, q * X - 0.1, q * X + 0.1, -Z, Z, F - 0.4); }
path(g, 0, 3.4, Z + 1.1, Z + 6.2, (x, z) => ground(x, z) + 0.06, { irregular: true, step: 0.6, cols: 5, hex: '#b9b6ab' });

// ==== hall of the magistrate ========================================================================================================
const hx = 0.7, hz = -58.6, turn = -0.172, YARD = ground(hx, hz + 4), Y = YARD + 0.32, m = k.at(hx, hz, turn, Y), D = 0.46;
const h = office(m, { bx: Array(6).fill(2.8), bz: [3.75, 1.35], y: 0, H: 2.95, B: 0.44, r: 0.16, col: RED, beam: DEEP, plateCol: '#2d665b', zone: '#b9c2ae', foot: 0.12, colN: 7, inner: [[3, 1], [4, 1], [5, 1]] },
  { over: 1.3, rise: 2.35, lift: 0.56, split: 0.42, gable: '#a8573f', tiles: 'sew', tileHex: '#e0ddd2', course: 0.54, rearCourse: 1.2, rafters: 0.85, rows: 2 },
  { crest: 0.46, heads: { pal, front: 's', wings: 1, fine: false, reach: 0.45, corners: [[1, 1], [-1, 1]] } });
const P = h.S.s.P, up = h.top - 0.34, zp = h.Z - 1.35, room = m.at(0, zp), front = m.at(0, h.Z), wood = { wood: RED, fill: WHITE };
deck(m, [-h.X + 0.1, h.X - 0.1], [-h.Z + 0.1, h.Z - 0.02], D, { hex: '#8d6a4b', along: 'x', gap: 0.5, edges: '', under: false });
for (const c of 'sew') apron(h.S[c], 0, D - 0.16, { hex: '#d9c4a6', sill: c === 's' ? '#a98152' : RED, high: 0.16, holes: 1, proud: 0.06 });
const plain = { t: 'wall', ...wood, rails: [0.45, 0.8], posts: 0 }, door = { t: 'door', ...wood, n: 2, kind: 'grid', foot: 0.24, sill: 0.1, side: 0.75, top: 0.8, leaf: '#3d7d78', paper: '#b7c9bf' };
panel(front, P[0] + 0.15, P[1] - 0.15, D, up, { ...door, t: 'window', n: 4, side: 0, foot: 0, sill: 0.17, top: 0.84, below: '#2f6a64', paper: '#8fb0a8', lit: true });
panel(m.at(P[1], 0, Math.PI / 2), -h.Z + 0.12, -zp - 0.1, D, up, plain); // return wall of the closed bay
run(room, P.slice(1, 4), D, up, [door, { ...door, side: 0.6 }], 0.12); panel(room, P[5] + 0.1, P[6] - 0.15, D, up, { ...door, t: 'window', foot: 0, sill: 0.3, kind: 'none', leaf: '#8a3a2f', paper: '#e9e6dc' });
for (const [x, q] of [[P[3], 1], [P[5], -1]]) panel(m.at(x, 0, q * Math.PI / 2), q > 0 ? -zp + 0.1 : -h.Z + 0.12, q > 0 ? h.Z - 0.12 : zp - 0.1, D, up, plain);
innerPosts(m, [0, 1, 2, 6].map(i => [P[i], zp]), 0, h.plate, 0.13, RED);
for (const f of [m.at(0, -h.Z), h.S.n.f.at(0, h.Z)]) for (const i of [3, 4]) { const inside = f.m[3] === m.m[3], a = P[i] + 0.15, b = P[i + 1] - 0.15; panel(f, inside ? a : -b, inside ? b : -a, D, up, { t: 'plank', n: 4, sill: 0.1, top: 0.8, leaf: '#2f7f6e', wood: RED, fill: WHITE }); }
run(h.S.n.f.at(0, h.Z), h.S.n.P.slice(0, 2), D, up, [plain], 0.15); run(h.S.n.f.at(0, h.Z), h.S.n.P.slice(3), D, up, [plain], 0.15);
panel(h.S.w.f.at(0, h.X), -h.Z + 0.12, zp - 0.1, D, up, { ...door, side: 1.35 }); panel(h.S.w.f.at(0, h.X), zp + 0.1, h.Z - 0.12, D, up, plain);
panel(h.S.e.f.at(0, h.X), -zp + 0.1, h.Z - 0.12, D, up, { ...plain, posts: 1 }); panel(h.S.e.f.at(0, h.X), -h.Z + 0.12, -zp - 0.1, D, up, plain);
openRoof(m, h, { x0: P[3], x1: P[5], frames: [P[4]], wood: '#6b4a38', carved: TEAL, plaster: '#ddd8c8', pitch: 0.7 });
const EX = h.X + 0.95, EZ = h.Z + 0.95;
terrace(m, -EX, EX, -EZ, EZ, 0, { bottom: -0.32, faces: 'sew', size: 1.9, row: 0.32, dressed: true, hex: '#b5ad9d', top: '#c9c3b5' });
stepStones(m, [1, 2, 3, 4, 5].map(i => (P[i] + P[i + 1]) / 2), h.Z + 0.4, 0, { w: 1.2, h: 0.24, d: 0.5, hex: '#a89a85' });
s.solid(m, -EX, EX, -EZ, EZ, 0); s.solid(m, -h.X, h.X, -h.Z, h.Z, D); s.solid(m, P[0] - 0.1, P[1] + 0.1, -h.Z - 0.1, h.Z + 0.1, h.top); s.solid(m, P[1], P[3], -h.Z - 0.1, zp + 0.1, h.top); s.solid(m, P[5], P[6] + 0.1, -h.Z - 0.1, zp + 0.1, h.top); s.solid(m, P[3], P[5], -h.Z - 0.1, -h.Z + 0.1, h.top); s.poles(m, P.slice(2).map(x => [x, h.Z]), h.top, 0.17);

// ==== walls of field stones under tiles: beside the gate, and behind the hall ==============================================================
const line = pts => pts.map(([x, z]) => [x, z, ground(x, z)]), wall = { h: 1.75, foot: 1.2, coarse: 1.7, courses: 0, body: '#c9c1ae', stone: '#8d867a' };
yardWall(s, line([[-10.5, -0.6], [-7.6, -0.4], [-X - 0.35, 0]]), wall); yardWall(s, line([[X + 0.35, 0], [7.6, -0.4], [10.5, -0.6]]), wall);
yardWall(s, [[-12.2, hz + 9], [-12.2, hz - 6.6], [0.7, hz - 7.4], [13.4, hz - 6.6], [13.4, hz + 9]].map(p => [...p, YARD]), { ...wall, front: -1, coarse: 2.6 });

await publish(k, {
  id: 'asan-onju-amun', name: '온주아문및동헌', en: 'Onjuamun Gate and Magistrate Hall, Asan', gu: '아산', enGu: 'Asan', ...at, code: '21-0000160000000-34',
  yards: [{ level: sea + YARD, outline: [[-12, hz - 7], [13.2, hz - 7], [13.2, hz + 13], [-12, hz + 13]] }], // the yard before the hall is even in the photographs
  footprint: [[-10.8, 6], [10.8, 6], [10.8, -10], [13.8, -50], [13.8, hz - 7.8], [-12.6, hz - 7.8], [-12.6, -50], [-10.8, -10]], coll: s.coll,
  notes: {
    documented: 'two buildings. The gate, rebuilt in 1871: 3 by 2 bays on two floors, a passage below and a boarded floor above with a railing on four sides, square tapered stones 1.5 m high under round posts, a hip and gable roof, the board Onjuamun. The hall: 6 by 2 bays under a hip and gable roof, about 50 m to the north, restored in 1993.',
    seen: 'dark red posts and doors, green railing, a blue board with pale characters, blue cloud shaped boards under the ends of the floor, boarded ends, the middle bay open, flat stones in the grass before it. At the hall: one closed bay with a wide green window at the left, a porch, green doors between white panels, two open bays, a low plastered apron with air holes, stepping stones, walls of field stones.',
    estimated: 'which mapped outline is the gate (its size and heading fit, and the hall appears through its passage), bay widths, all heights except the stones of the gate, the bracket shapes and painted bands, the partitions and the rear of the hall, how far the walls run.',
    left: 'the way up to the floor of the gate, which no photograph shows, and the gravel of the yard.',
  },
});
