// Guesthouse of old Yeongwol, where the deposed boy king Danjong was kept and died in 1457: three halls end to end (west wing 4 bays, main hall 3, east wing Gwanpungheon 5), the outer
// gate and the raised pavilion Jagyuru in its own walled corner. The row is mapped (44 by 9 m). The official photograph is a view from straight above:
// the places of gate, pavilion, walls and trees are taken from it, everything below the eaves is estimated.
import { gyeja } from '../pavilions/parts-railing.mjs';
import { stair } from '../pavilions/parts-site.mjs';
import { apron } from '../gwana-west/parts-base.mjs';
import { path, steps, terrace } from '../halls-south/parts-yard.mjs';
import { plankDoor } from '../halls-south/parts-doors.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { yardWall } from '../houses2/parts-site.mjs';
import { guesthouse } from './parts-guesthouse.mjs';
import { nameBoard } from './parts-names.mjs';
import { office, run } from './parts-office.mjs';
import { tower } from './parts-tower.mjs';
import { open, publish, quad } from './parts-site.mjs';

const at = { lat: 37.183933, lon: 128.470498, ry: 0.0368 };
const RED = '#74382b', DARK = '#4f2a22', DEEP = '#3a6b59', WHITE = '#e6e1d3';
const s = await open({ ...at, seed: 449, wood: 'painted', tint: { timber: RED, red: '#4c6b57', redDark: '#46251e', green: DEEP, greenHi: '#c39a6a', soffit: '#98957a', stoneHi: '#c0b8a8', board: '#6a3a2c' } }), { k, ground } = s;
const pal = { seat: '#6d3529', wing: '#4b7f68', wing2: '#a9643f', arm: DEEP, block: '#b98a4c', beam: '#5b4a3c' };

// ==== the row of three halls ==========================================================================================================
const Y = 0.5, D = Y + 0.42, bay = (n, w) => Array(n).fill(w), r = k.at(-2.05, 0), bz = [3.2, 3.2];
const { M, W, E } = guesthouse(r, {
  main: { bx: bay(3, 3.55), H: 3.15, B: 0.46, rise: 2.72 }, west: { bx: bay(4, 3.2), H: 2.85, B: 0.32, rise: 2.5 }, east: { bx: bay(5, 3.4), H: 2.85, B: 0.32, rise: 2.5 }, over: 1.3, pal, heads: { fine: false, wings: 2, reach: 0.45 }, wingHeads: false, verge: 0.55,
  frame: { bz, y: Y, r: 0.18, col: RED, beam: DEEP, plateCol: '#46604f', zone: '#a39a7e', foot: 0.16, colN: 6 }, roof: { lift: 0.25, split: 0.42, gable: '#a89a84', course: 0.8, rearCourse: 2.2, rafters: 1.5, lod: 2, rows: 2, tileHex: '#b9b5a9' },
});
const lattice = { t: 'door', n: 4, kind: 'grid', foot: 0.24, sill: 0.08, top: 0.8, leaf: '#5d4334', wood: DARK, paper: '#d9cfb6', fill: WHITE }, wall = { t: 'wall', fill: WHITE, wood: DARK, rails: [0.42], posts: 1 }, window = { ...lattice, t: 'window', n: 2, foot: 0, sill: 0.3, kind: 'none', side: 0.75 };
const pair = { ...lattice, n: 2, side: 0.62 }, dim = { ...pair, kind: 'none' }, face = (h, specs) => run(h.f.at(0, h.Z), h.S.s.P, D, h.top - 0.34, specs, 0.17);
face({ ...M, f: r }, [dim, { ...pair, side: 0.4 }, dim]); face(W, [window, dim, dim, window]); face(E, [window, pair, { ...pair, lit: true, side: 0.4 }, pair, window]);
for (const h of [M, W, E]) { const f = h === M ? r : h.f; run(f.at(0, 0, Math.PI).at(0, h.Z), h.S.n.P, Y, h.top - 0.34, [{ ...wall, posts: 0, rails: [0.5] }], 0.17); apron({ ...h.S.s, f }, Y, D - 0.1, { hex: '#bfb39d', sill: DARK, holes: 0, high: 0.14, proud: 0.05 }); }
run(W.S.w.f.at(0, W.X), W.S.w.P, Y, W.top - 0.34, [wall], 0.17); run(E.S.e.f.at(0, E.X), E.S.e.P, Y, E.top - 0.34, [wall], 0.17);
for (const c of 'ew') quad(M.S[c].f, -M.Z, M.Z, W.top, M.plate, M.X + 0.01, WHITE); // walls of the main hall over the lower roofs
nameBoard(E.f, '觀風軒', { y: E.top - 0.34, z: E.Z + 0.42, size: 0.44, lean: 0.24, ground: '#201c1a', ink: '#ece6d6', rim: DARK });
const X0 = W.x - W.X - 2.05, X1 = E.x + E.X - 2.05, zt = 3.2 + 1.2;
terrace(k, X0 - 0.9, X1 + 0.9, -4, zt, Y, { faces: 'sew', size: 3, row: 0.25, dressed: true, hex: '#aaa395', top: '#b7a98d' });
for (const [x, w] of [[-2.05, 2.6], [E.x - 2.05, 2]]) { steps(k.at(x, zt), w, Y, 0, { cheek: '', rise: 0.17 }); s.treads(k.at(x, zt), w, Y, 0, { rise: 0.17 }); }
s.solid(k, X0 - 0.9, X1 + 0.9, -4, zt, Y); s.solid(k, X0 - 0.16, X1 + 0.16, -3.36, 3.32, M.top);

// ==== paved ways that the excavation found: from the main hall to the inner gate, from Gwanpungheon round to the pavilion ==========================
const way = { irregular: true, step: 1.2, hex: '#aca594' }, ex = E.x - 2.05;
path(k, -2.05, 1.5, zt + 0.7, 20.6, 0.05, { ...way, cols: 2 }); path(k, ex, 0.95, zt + 0.7, 12.2, 0.05, way); path(k.at(ex, 11.8, Math.PI / 2), 0, 0.95, 0.5, 33.4, (x, z) => ground(ex + z, 11.8) + 0.07, way);

// ==== outer gate: three bays under one gable roof, board leaves on the middle line =============================================================
const g = k.at(-1.4, 34), t = office(g, { bx: [2.5, 2.9, 2.5], bz: [1.75, 1.75], y: 0.2, H: 2.9, B: 0.3, r: 0.17, col: RED, beam: DEEP, plateCol: DEEP, zone: WHITE, foot: 0.2, colN: 5, inner: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  { ends: ['gable', 'gable'], out: [0.75, 0.75], over: 1.2, rise: 1.75, lift: 0.24, gable: WHITE, tiles: 's', tileHex: '#b9b5a9', course: 0.76, rearCourse: 1.4, rafters: 1.4, lod: 2, rows: 2 }, { crest: 0.3 });
t.S.s.P.slice(1).forEach((b, i) => { const a = t.S.s.P[i] + 0.18; for (const f of i === 1 ? [] : [g, g.at(t.S.s.P[i] + b, 0, Math.PI)]) plankDoor(f, a, b - 0.18, 0.4, t.top - 0.36, { n: 2, wood: '#73382c' }); });
for (const q of [-1, 1]) { g.at(q * 1.26, 0, q > 0 ? Math.PI + 1.4 : -1.4).box(0, 1.2, 0.4, t.top - 0.36, -0.035, 0.035, '#73382c', { skip: '' }); s.solid(g, Math.min(q * 1.45, q * 3.95), Math.max(q * 1.45, q * 3.95), -0.12, 0.12, t.top); }
terrace(g, -4.7, 4.7, -2.4, 2.4, 0.2, { faces: 'sewn', size: 2.4, row: 0.2, dressed: true, hex: '#b5ae9f', top: '#b9b09c' }); s.solid(g, -4.7, 4.7, -2.4, 2.4, 0.2); s.poles(g, t.S.s.P.flatMap(x => [[x, -1.75], [x, 1.75]]), t.top, 0.18);

// ==== Jagyuru: a pavilion of 3 by 2 bays on posts, turned a little out of line with the halls ===================================================
const G = s.high(47.7, 30.8, 5, 4) + 0.05, j = k.at(47.7, 30.8, 0.17, G), F = 2.45, J = tower(j, {
  frame: { bx: [2.4, 2.9, 2.4], bz: [2.4, 2.4], y: 0.75, H: 4.35, B: 0.42, r: 0.18, col: RED, beam: DEEP, plateCol: '#46604f', zone: '#a39a7e', colN: 6, inner: [[1, 1], [2, 1]] },
  roof: { over: 1.5, rise: 2.3, lift: 0.6, split: 0.46, gable: '#7a5a48', tiles: 's', tileHex: '#b9b5a9', course: 0.7, rearCourse: 1.8, rafters: 1.6, rows: 2 },
  extra: { crest: 0.46, heads: { pal, front: 's', fine: false, reach: 0.45, corners: [[1, 1], [-1, 1]] } }, F, out: 0.4, wood: { beam: DARK, board: '#7a5540' }, rafters: { wood: '#5f5141', carved: '#4b7f68', plaster: '#d3cab2', pitch: 1.6 },
});
const feet = J.S.s.P.flatMap(x => [-2.4, 0, 2.4].map(z => [x, z]));
for (const [x, z] of feet) j.cyl(x, z, -1.2, 0.77, 0.32, 0.25, 5, '#b3ab9b', { cap: true, low: 0.8 });
const { RX, RZ } = J, xs = -2.4; gyeja(j, [[RX, RZ], [RX, -RZ], [xs + 0.75, -RZ]], F, { gap: 5, c: '#7c3b2d', board: '#6d3428', h: 0.55, apron: 0.18 }); gyeja(j, [[xs - 0.75, -RZ], [-RX, -RZ], [-RX, RZ], [RX, RZ]], F, { gap: 5, c: '#7c3b2d', board: '#6d3428', h: 0.55, apron: 0.18 });
for (const c of stair(j, { x: xs, z: -RZ, turn: Math.PI, w: 1.3, y1: F, y0: 0, rise: 0.25, tread: 0.27, kind: 'timber', hex: '#7a5540' })) s.coll.push({ pts: c.pts.map(([x, z]) => { const p = j.w([x, 0, z]); return [p[0], p[2]]; }), h: G + c.h });
nameBoard(j, '子規樓', { y: J.top - 0.34, z: 2.4 + 0.42, size: 0.46, lean: 0.24, ground: '#201c1a', ink: '#ece6d6', rim: '#3a6b59' });
s.solid(j, -RX, RX, -RZ, RZ, F, F - 0.4); s.poles(j, feet, 0.77, 0.28); s.poles(j, feet, J.top, 0.18, 0.77);

// ==== walls and the two great ginkgos ===================================================================================================
const wallAs = { h: 1.7, foot: 1.05, coarse: 6.5, courses: 0, body: '#c6baa2', stone: '#938b7c' }, north = -5.6;
yardWall(s, [[-23.2, 19.4], [-23.2, north], [23.4, north], [23.4, -2]].map(p => [...p, 0]), { ...wallAs, front: -1 });
yardWall(s, [[5.6, 20.4], [24, 20.4]].map(p => [...p, 0]), wallAs); yardWall(s, [[41.4, 21.6], [40.4, 38.8], [42.4, 38.8]].map(([x, z]) => [x, z, ground(x, z)]), wallAs); yardWall(s, [[44.4, 38.8], [54.6, 38.8], [54.6, 21.6], [41.4, 21.6]].map(([x, z]) => [x, z, ground(x, z)]), wallAs);
for (const [x, z, h, q] of [[36.6, 2.6, 15, 3], [35.4, 15.4, 12.5, 6]]) { oldTree(k, x, z, ground(x, z), { sub: 0, h, r: h * 0.36, girth: h * 0.05, seed: q, shadeHex: '#2f5226', midHex: '#4d7a30', sunHex: '#74993f' }); s.solid(k, x - 0.6, x + 0.6, z - 0.6, z + 0.6, ground(x, z) + 4); }

await publish(k, {
  id: 'yeongwol-gwanpungheon', name: '영월부 관아', en: 'Yeongwol Government Office (Gwanpungheon and Jagyuru)', gu: '영월', enGu: 'Yeongwol', ...at, code: '13-0005340000000-32',
  footprint: [[-23.6, -6], [32, -6], [44, -2], [44, 21], [55, 21.2], [55, 39.2], [37.4, 39.2], [37.4, 21], [4, 21], [4, 37.2], [-6.3, 37.2], [-6.3, 20], [-23.6, 20]], coll: s.coll,
  notes: {
    documented: 'the guesthouse of old Yeongwol as repaired in 1791: the east wing Gwanpungheon of 5 bays, where Danjong was kept, the main hall of 3 bays and the west wing of 4 bays in one row; Jagyuru, a raised pavilion of 3 by 2 bays; the paved ways found by excavation in 2013 and 2015 between the main hall and the inner gate and from Gwanpungheon to Jagyuru.',
    seen: 'only a view from above: one long line of roofs with hipped ends and the verges of the main hall across it, the outer gate under a gable roof, Jagyuru turned a little and standing in its own walls, the walls of the yard, two very large trees.',
    estimated: 'everything below the eaves (depth of the bays, posts, doors, walls, brackets, colours, railing and the place of the stairs), all heights, the outer gate, which way the pavilion faces, the characters on the two boards.',
    left: 'the site of the inner gate, which is only a trace in the ground, the larger building beside the outer gate and the shed at the wall. The elevation data of the game drops by 7 m between the halls and the pavilion; each building stands on the ground it has there.',
  },
});
