// Cheongwollu, Andong: main hall on a high stone base between two wings that come forward like raised pavilions, a C shaped plan of the 1640s.
// Documented: seven bays across and four deep, main body on a very high base with a floored hall in the middle and heated rooms on both sides,
// wings dressed as raised floors, almost no ornament even on railings and window aprons.
// From the photograph: two bays in the face of each wing, reddish boards below, board shutters between white plaster above, gables over the
// wings with a knob on the ridge, rough stone bases, steps in the middle, a dark memorial stone, a row of field stones across the yard.
import { hall } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { range as roofRange } from '../houses/parts-range.mjs';
import { oldTree, stones } from '../houses/parts-yard.mjs';
import { C, KHS, finish, lines, open, posts, quad, slab, stair } from './parts-site.mjs';
import { ceiling, frames } from './parts-frame.mjs';
import { boardWall } from './parts-doors.mjs';
import { plainRail } from './parts-railing.mjs';

const at = { lat: 36.579672, lon: 128.548782, ry: -0.2454 };
const { k, ground } = await open({ ...at, seed: 2050, wood: 'dark', tint: { timber: '#54402f', timberDark: '#3a2c21', red: '#5b4635', redDark: '#46352a', green: '#514030', greenHi: '#8a7660', board: '#5d4633', soffit: '#94836a', tile: '#4b4e4c', tileHi: '#7c7f79' } });
const WHITE = '#e3dccb', LEAF = '#4f3a2b', RUST = '#8c5638', B = 2.15, N = 7, X = N * B / 2, Dm = 2.5, Dw = 2.9, zm = -2.9, zj = zm + Dm, zf = zj + 2 * Dw;
const T1 = 0.4, F = T1 + 1.42, TOP = F + 2.3, r = 0.16, wx = X - B, over = 1.15, stone = { size: 0.6, row: 0.28, hex: '#a3957d', joint: '#7a6b55', amt: 0.26 };

// ---- main body: seven bays by two, ridge along the front ------------------------------------------------------------------
const mk = k.at(0, zm), rise = 2.15, lift = 0.42, split = 0.42;
const shutter = { t: 'plank', n: 2, sill: 0.42, side: 0.3, top: 0.8, leaf: LEAF, fill: WHITE }, blank = { t: 'wall', fill: WHITE, rails: [0.3, 0.72], posts: 1 }, small = { t: 'window', n: 2, kind: 'grid', sill: 0.3, side: 0.55, top: 0.74, foot: 0, paper: '#d8cdb2', leaf: LEAF, fill: WHITE };
const h = hall(mk, { bx: Array(N).fill(B), bz: [Dm, Dm], y: F - 0.05, H: TOP - F + 0.05, B: 0.24, r, zone: WHITE, over, foot: 0.05, stone: null, square: true, inner: [[2, 1], [3, 1], [4, 1], [5, 1]], roofing: null, fill: { n: [small, blank, shutter, null, shutter, blank, { ...small, lit: true }], e: [blank, small], w: [small, blank] } });
const main = roofRange(mk, { a: -X - over, b: X + over, ends: ['hip', 'hip'], Z: Dm, over, plate: h.plate, eave: h.eave, rise, lift, split, rows: 3, rafters: 0.68, course: 0.5, gable: WHITE });
const M = 1.5 * B, inside = ceiling(mk, h, { rise, span: [-M, M], wood: '#4f3f31', plaster: '#cfc4a9', pitch: 0.6 });
frames(mk, h, [-B / 2, B / 2], inside, { wood: '#5b4635', carved: '#6a523e' });
for (const s of [1, -1]) for (const z of [-1, 1]) // walls of the rooms towards the hall
  panel(mk.at(s * M, z * Dm / 2, -s * Math.PI / 2), -Dm / 2 + r, Dm / 2 - r, F, TOP - 0.15, { t: 'door', n: 2, kind: 'straight', side: 0.55, top: 0.84, foot: 0.24, leaf: '#6b543f', paper: '#ddd3ba', fill: WHITE, lit: s * z > 0 });
quad(mk.at(0, -Dm, Math.PI), -B / 2, B / 2, F + 0.02, F + 0.5, 0, LEAF); // low apron in the bay that stands open behind

// high base between the wings, floor, steps
stoneFace(k.at(0, zj + 0.75), -M - 0.1, M + 0.1, T1 - 0.6, F - 0.42, 0, { ...stone, deep: 3 }); k.poly([[-M, F - 0.42, zj + 0.75], [M, F - 0.42, zj + 0.75], [M, F - 0.42, zj - 0.5], [-M, F - 0.42, zj - 0.5]], '#a8977a');
quad(k, -M, M, F - 0.42, F - 0.14, zj - 0.3, '#201913');
deck(k, [-M, M], [zm - Dm, zj + 0.08], F, { hex: '#7d654e', gap: 0.45 });
const up = stair(k, { x: 0, z: zj + 0.75, w: 1.9, y1: F - 0.64, y0: T1 - 0.4, rise: 0.21, tread: 0.32, hex: '#a89a83' }), on = stair(k, { x: 0, z: zj + 0.12, w: 1.3, y1: F - 0.2, y0: F - 0.42, rise: 0.2, tread: 0.34, hex: '#a89a83' });
for (const [d, side] of [['n', Math.PI], ['e', Math.PI / 2], ['w', -Math.PI / 2]]) { const half = d === 'n' ? X : Dm; stoneFace(mk.at(0, 0, side), -half - 0.5, half + 0.5, 0, F - 0.4, (d === 'n' ? Dm : X) + 0.5, { ...stone, size: 0.75, row: 0.34, deep: 4 }); }
for (const [a, b, c, d] of [[-X - 0.5, X + 0.5, -Dm - 0.5, -Dm], [-X - 0.5, -X, -Dm, Dm], [X, X + 0.5, -Dm, Dm]]) mk.poly([[a, F - 0.4, d], [b, F - 0.4, d], [b, F - 0.4, c], [a, F - 0.4, c]], '#a8977a');
for (const [f, half, d] of [[mk.at(0, 0, Math.PI), X, Dm], [mk.at(0, 0, Math.PI / 2), Dm, X], [mk.at(0, 0, -Math.PI / 2), Dm, X]]) quad(f, -half, half, F - 0.42, F + 0.04, d - 0.01, '#8b7a63');

// ---- wings: two bays wide, two deep, boarded store below, room and floor above ------------------------------------------------
const wrise = 1.9;
for (const s of [1, -1]) {
  const w = k.at(s * wx, (zj + zf) / 2, -Math.PI / 2), g = hall(w, { bx: [Dw, Dw], bz: [B, B], y: T1, H: TOP - T1, B: 0.24, r, zone: WHITE, over, foot: 0.12, square: true, skipCol: i => i === 0, roofing: null, stone: '#a59a86' });
  const roof = roofRange(w, { a: -Dw - 1.7, b: Dw + over, ends: ['joint', 'hip'], Z: B, over, plate: g.plate, rise: wrise, lift, split: 0.46, rows: 3, rafters: 0.62, course: 0.46, gable: WHITE, clip: (x, y) => x > -Dw + over - 0.3 || y > main.at(x + Dw + Dm) - 0.1 });
  eaveTiles(w, { EX: Dw + over, EZ: roof.EZ, eave: roof.eave, lift, split: 0.46 }, { sides: 'e', hex: '#a5a79f' });
  const yk = roof.ridge + lift * 0.55 + 0.6, xk = Dw + over - 0.46 * roof.EZ; w.cyl(xk, 0, yk - 0.05, yk + 0.14, 0.11, 0.17, 6, '#50565b'); w.cyl(xk, 0, yk + 0.14, yk + 0.36, 0.17, 0.04, 6, '#5b6167', { cap: true });
  for (const [n, F1] of Object.entries(g.S)) {
    if (n === 'w') continue;
    const inner = n === (s > 0 ? 's' : 'n'), face = n === 'e', f = F1.f.at(0, F1.d);
    f.box(-F1.half, F1.half, F - 0.16, F + 0.06, -0.08, 0.1, C.timber, { skip: 'n', low: 0.7 }); // floor beam between the two levels
    F1.P.slice(1).forEach((x, i) => {
      const a = F1.P[i] + r * 0.8, b = x - r * 0.8, m = (a + b) / 2;
      quad(f, a, b, T1 - 0.05, T1 + 0.14, 0, '#97897a');
      for (const [p, q] of [[a, m - 0.05], [m + 0.05, b]]) boardWall(f, p, q, T1 + 0.14, F - 0.16, { hex: face ? RUST : '#6f4c36', rails: [0.06, 0.52], board: 0.34 });
      f.box(m - 0.05, m + 0.05, T1 + 0.1, F - 0.16, 0, 0.08, C.timber, { skip: 'nbt' });
      const open_ = inner && (s > 0 ? i === 1 : i === 0); // the bay next to the hall opens to the floor in front of it
      panel(f, a, b, F + 0.06, TOP - 0.34, open_ ? { t: 'plank', n: 2, sill: 0.1, side: 0.42, top: 0.84, leaf: LEAF, fill: WHITE } : { ...shutter, sill: 0.3, side: face ? 0.26 : 0.5, top: 0.78, over: WHITE, below: '#5d4633' });
    });
  }
  // rough base under the wing
  terrace(k, s * wx - B - 0.75, s * wx + B + 0.75, zj + 0.76, zf + 0.85, T1, { bottom: -0.55, faces: 'sew', ...stone, size: 0.7, top: '#b3a182', deep: 3 });
  const lx = s * (M + 0.02), rail = [[lx - s * 0.62, zj + 0.1], [lx - s * 0.62, zj + Dw]]; // narrow floor along the inner side of the wing
  deck(k, [Math.min(lx, lx - s * 0.68), Math.max(lx, lx - s * 0.68)], [zj + 0.08, zj + Dw], F - 0.02, { along: 'x', hex: '#7d654e', gap: 0.45, t: 0.14 });
  for (const z of [zj + 0.9, zj + 1.9, zj + Dw - 0.1]) k.beam([lx - s * 0.6, T1 - 0.1, z], [lx - s * 0.6, F - 0.15, z], 0.12, 0.12, C.timber, { ends: '' });
  plainRail(k, rail, F, { c: '#5b4635', brace: false, gap: 0.95, h: 0.42 });
}

// ---- yard: middle terrace, memorial stone, row of stones, pine ---------------------------------------------------------------
const zy = zf + 0.9;
k.box(-M + 0.7, M - 0.7, -3, T1 - 0.4, zj + 0.7, zf - 1.6, '#a69678', { skip: 'b' }); const mid = stair(k, { x: 0, z: zf - 1.6, w: 3.6, y1: T1 - 0.58, y0: ground(0, zf - 1), rise: 0.18, tread: 0.4, hex: '#a3957d' });
{ const x = -4.4, z = zy + 0.75, y = ground(x, z); k.box(x - 0.75, x + 0.75, y - 0.8, y + 0.2, z - 0.4, z + 0.4, '#b4b4b0'); k.box(x - 0.52, x + 0.52, y + 0.2, y + 0.95, z - 0.12, z + 0.12, '#2f3233', { skip: 'b' }); quad(k, x - 0.4, x + 0.4, y + 0.38, y + 0.82, z + 0.125, '#4b4f50'); }
const line = [-8.6, -5, -1.4].map(x => [x, zy + 2.6, ground(x, zy + 2.6) - 0.02]), line2 = [1.4, 5, 8.8].map(x => [x, zy + 2.6, ground(x, zy + 2.6) - 0.02]);
for (const l of [line, line2]) stones(k, l, { size: 0.55, h: 0.26, hex: '#a59880' });
oldTree(k, 7.4, zy + 2.7, ground(7.4, zy + 2.7), { h: 7.6, r: 1.8, girth: 0.26, seed: 5, bark: '#7a5540', shadeHex: '#22391f', midHex: '#35552c', sunHex: '#4f7038' });

const cols = lines(Array(N).fill(B)).slice(2, 6).map(x => [x, zj]);
await finish(k, {
  id: 'andong-cheongwollu', name: '안동 청원루', en: 'Cheongwollu House, Andong', gu: '안동', enGu: 'Andong', ...at,
  footprint: [[-X - 1.2, zm - Dm - 1.2], [X + 1.2, zm - Dm - 1.2], [X + 1.2, zf + 1.2], [-X - 1.2, zf + 1.2]],
  coll: [[-X - 0.5, X + 0.5, zm - Dm - 0.5, zj, F - 0.4], [-M, M, zj, zj + 0.75, F - 0.42], [-M, M, zm - Dm, zj + 0.08, F], ...[1, -1].flatMap(s => { const a = s * M, b = s * X, p = Math.min(a, b), q = Math.max(a, b), e = a - s * 0.68; return [[p, q, zm - Dm, zf, TOP], [p - 0.75, q + 0.75, zj + 0.76, zf + 0.85, T1], slab([Math.min(a, e), Math.max(a, e)], [zj + 0.08, zj + Dw], F - 0.02, 0.14)]; }),
    [-M + 0.7, M - 0.7, zj + 0.7, zf - 1.6, T1 - 0.4], ...posts(cols, TOP, 0.15), ...up, ...on, ...mid],
  notes: `House modelled from the ${KHS('Treasure 2050, 12-0020500000000-37')}: rebuilt in the 17th century, restrained, without ornament on railings and aprons. Seven bays by four, the high base of the main body and the wings that look like raised floors follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0056582); the hall in the middle with heated rooms on both sides follows the heritage wiki of the Academy of Korean Studies (dh.aks.ac.kr). Faces of the wings, reddish boards, shutters, white plaster, gables, stone bases, steps, memorial stone and field stones are read from the one official photograph. Centre, heading and the 17.4 by 13 m follow the mapped outline. Estimated: bay widths, the split of the depth into two bays of main body and two of wing, heights, rear and outer sides, the railing on the inner side of the wings, and that the roof of the main body runs through. The walls round the yard are left out.`,
});
